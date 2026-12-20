"""Atomic ticket reservation service preventing overbooking and duplicate tickets."""

import secrets

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.permissions import assert_event_owner
from app.models import Event, Ticket, TicketCategory, TicketStatus, User
from app.schemas.events import EventReservationRow, TicketRead
from app.services import qr_service


def _to_ticket_read(ticket: Ticket) -> TicketRead:
    return TicketRead(
        id=ticket.id,
        event_id=ticket.event_id,
        category_id=ticket.category_id,
        participant_id=ticket.participant_id,
        token_id=ticket.token_id,
        qr_token=qr_service.create_token(ticket),
        status=ticket.status,
        issued_at=ticket.issued_at,
        used_at=ticket.used_at,
        event_title=ticket.event.title,
        event_venue=ticket.event.venue,
        event_starts_at=ticket.event.starts_at,
        event_type=ticket.event.event_type,
        club_id=ticket.event.club_id,
        club_name=ticket.event.club.name,
        club_color=ticket.event.club.color,
        category_name=ticket.category.name,
    )


def _load_ticket_read(db: Session, ticket_id: int) -> TicketRead:
    stmt = (
        select(Ticket)
        .options(
            joinedload(Ticket.event).joinedload(Event.club),
            joinedload(Ticket.category),
        )
        .where(Ticket.id == ticket_id)
    )
    ticket = db.execute(stmt).scalar_one()
    return _to_ticket_read(ticket)


def _integrity_conflict_detail(exc: IntegrityError) -> str:
    msg = str(exc.orig).lower()
    if "participant_event" in msg or ("participant_id" in msg and "event_id" in msg):
        return "You already have a ticket for this event"
    if "reserved_lte_quota" in msg or "quota" in msg:
        return "This ticket category is full"
    if "token_id" in msg:
        return "Token collision; please retry reservation"
    return "Reservation could not be completed due to a conflict"


def reserve_ticket(
    db: Session,
    *,
    event_id: int,
    category_id: int,
    participant: User,
) -> TicketRead:
    """Reserve one free ticket atomically in a single DB transaction.

    Concurrency safety:
    1. Locks the target TicketCategory row via SELECT ... FOR UPDATE.
    2. Verifies the category belongs to the requested event.
    3. Checks no existing ticket for (participant_id, event_id).
    4. Checks reserved_count < quota under the lock.
    5. Inserts the VALID ticket and increments reserved_count.
    6. Commits once; maps any IntegrityError to HTTP 409 (never 500).
    """
    try:
        event_exists = db.execute(select(Event.id).where(Event.id == event_id)).scalar_one_or_none()
        if event_exists is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )

        category_stmt = (
            select(TicketCategory)
            .where(TicketCategory.id == category_id)
            .with_for_update()
        )
        category = db.execute(category_stmt).scalar_one_or_none()
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Ticket category not found",
            )
        if category.event_id != event_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Ticket category does not belong to this event",
            )

        existing_stmt = select(Ticket.id).where(
            Ticket.participant_id == participant.id,
            Ticket.event_id == event_id,
        )
        if db.execute(existing_stmt).scalar_one_or_none() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You already have a ticket for this event",
            )

        if category.reserved_count >= category.quota:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This ticket category is full",
            )

        ticket = Ticket(
            event_id=event_id,
            category_id=category.id,
            participant_id=participant.id,
            token_id=secrets.token_urlsafe(24),
            status=TicketStatus.VALID,
        )
        db.add(ticket)
        category.reserved_count += 1
        db.flush()
        ticket_id = ticket.id
        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=_integrity_conflict_detail(exc),
        ) from exc

    return _load_ticket_read(db, ticket_id)


def list_my_tickets(db: Session, participant: User) -> list[TicketRead]:
    """Return the signed-in student's tickets with event, club, and category eager-loaded."""
    stmt = (
        select(Ticket)
        .options(
            joinedload(Ticket.event).joinedload(Event.club),
            joinedload(Ticket.category),
        )
        .where(Ticket.participant_id == participant.id)
        .order_by(Ticket.issued_at.desc(), Ticket.id.desc())
    )
    tickets = db.execute(stmt).scalars().all()
    return [_to_ticket_read(t) for t in tickets]


def list_event_reservations(
    db: Session,
    *,
    event_id: int,
    organizer: User,
) -> list[EventReservationRow]:
    """List reservations for an event strictly owned by the organizer's club (eager-loaded)."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    assert_event_owner(organizer, event)

    stmt = (
        select(Ticket)
        .options(joinedload(Ticket.participant), joinedload(Ticket.category))
        .where(Ticket.event_id == event_id)
        .order_by(Ticket.issued_at.desc(), Ticket.id.desc())
    )
    tickets = db.execute(stmt).scalars().all()
    return [
        EventReservationRow(
            ticket_id=t.id,
            event_id=t.event_id,
            category_id=t.category_id,
            category_name=t.category.name,
            participant_id=t.participant_id,
            participant_name=t.participant.full_name,
            participant_email=t.participant.email,
            status=t.status,
            issued_at=t.issued_at,
            used_at=t.used_at,
        )
        for t in tickets
    ]
