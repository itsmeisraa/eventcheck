"""Business logic for clubs, events, and ticket categories."""

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.permissions import assert_club_ownership, assert_event_owner
from app.models import Club, Event, EventType, TicketCategory, User
from app.schemas.events import EventCreate, TicketCategoryCreate, TicketCategoryUpdate


def list_clubs(db: Session) -> list[Club]:
    return list(db.execute(select(Club).order_by(Club.name.asc())).scalars().all())


def _load_event_with_relations(db: Session, event_id: int) -> Event:
    stmt = (
        select(Event)
        .options(joinedload(Event.club), selectinload(Event.categories))
        .where(Event.id == event_id)
    )
    event = db.execute(stmt).scalar_one_or_none()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    return event


def list_events(
    db: Session,
    *,
    club_id: int | None = None,
    event_type: EventType | None = None,
    upcoming_only: bool = False,
    q: str | None = None,
) -> list[Event]:
    """List events with club and categories eager-loaded (no N+1)."""
    stmt = (
        select(Event)
        .options(joinedload(Event.club), selectinload(Event.categories))
        .order_by(Event.starts_at.asc(), Event.id.asc())
    )
    if club_id is not None:
        stmt = stmt.where(Event.club_id == club_id)
    if event_type is not None:
        stmt = stmt.where(Event.event_type == event_type)
    if upcoming_only:
        stmt = stmt.where(Event.starts_at >= datetime.now(timezone.utc))
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(Event.title.ilike(pattern) | Event.venue.ilike(pattern))

    return list(db.execute(stmt).unique().scalars().all())


def get_event_by_id(db: Session, event_id: int) -> Event:
    return _load_event_with_relations(db, event_id)


def create_event(db: Session, user: User, payload: EventCreate) -> Event:
    """Create an event strictly owned by the organizer's club."""
    target_club_id = payload.club_id if payload.club_id is not None else user.club_id
    if target_club_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must belong to a club to create an event",
        )
    assert_club_ownership(user, target_club_id)

    event = Event(
        club_id=target_club_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        event_type=payload.event_type,
        venue=payload.venue.strip(),
        starts_at=payload.starts_at,
        ends_at=payload.ends_at,
        is_outdoor=payload.is_outdoor,
        latitude=payload.latitude,
        longitude=payload.longitude,
        created_by=user.id,
    )
    db.add(event)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not create event due to a data conflict",
        ) from exc

    return _load_event_with_relations(db, event.id)


def create_category(
    db: Session,
    user: User,
    event_id: int,
    payload: TicketCategoryCreate,
) -> TicketCategory:
    """Add a ticket category to an event owned by the organizer's club."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    assert_event_owner(user, event)

    category = TicketCategory(
        event_id=event.id,
        name=payload.name.strip(),
        quota=payload.quota,
        reserved_count=0,
    )
    db.add(category)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name already exists for this event",
        ) from exc

    db.refresh(category)
    return category


def update_category(
    db: Session,
    user: User,
    event_id: int,
    category_id: int,
    payload: TicketCategoryUpdate,
) -> TicketCategory:
    """Update category name or quota atomically (e.g. 100 -> 120), never below reserved_count."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    assert_event_owner(user, event)

    # Row-level lock prevents racing with concurrent reservations while adjusting quota.
    stmt = (
        select(TicketCategory)
        .where(TicketCategory.id == category_id, TicketCategory.event_id == event_id)
        .with_for_update()
    )
    category = db.execute(stmt).scalar_one_or_none()
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ticket category not found for this event",
        )

    if payload.quota is not None:
        if payload.quota < category.reserved_count:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Cannot lower quota to {payload.quota}: "
                    f"{category.reserved_count} seats are already reserved"
                ),
            )
        category.quota = payload.quota

    if payload.name is not None:
        category.name = payload.name.strip()

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Category update conflicts with existing data",
        ) from exc

    db.refresh(category)
    return category
