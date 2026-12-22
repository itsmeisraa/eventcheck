"""Event routes – create, list, view events."""

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.core.database import get_db
from app.models import User, Event, TicketCategory
from app.schemas.event import EventPublic, EventWithCategories, CategoryPublic
from app.schemas.ticket import ReservationRequest
from app.services.reservation import reserve_ticket
from app.services.qr import make_qr_token
from app.services.auth import get_current_user


router = APIRouter(prefix="/events", tags=["events"])


@router.get("", summary="List upcoming events")
def list_events(db: Session = Depends(get_db)):
    """Return all events (public – no auth required for MVP)."""
    stmt = select(Event).order_by(Event.starts_at.desc())
    events = db.scalars(stmt).all()
    # Attach empty category lists for now
    result = []
    for ev in events:
        cats = db.scalars(select(TicketCategory).where(TicketCategory.event_id == ev.id)).all()
        result.append({
            "id": ev.id,
            "title": ev.title,
            "description": ev.description,
            "venue": ev.venue,
            "starts_at": ev.starts_at,
            "is_outdoor": ev.is_outdoor,
            "latitude": ev.latitude,
            "longitude": ev.longitude,
            "categories": [
                {"id": c.id, "name": c.name, "quota": c.quota, "price": c.price}
                for c in cats
            ],
        })
    return result


@router.post("", response_model=EventPublic, summary="Create a new event (Organizer only)")
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Organizer creates a new event."""
    if current_user.role != "ORGANIZER":
        raise HTTPException(status_code=403, detail="Only organizers can create events")

    event = Event(
        title=payload.title,
        description=payload.description,
        venue=payload.venue,
        starts_at=payload.starts_at,
        is_outdoor=payload.is_outdoor,
        latitude=payload.latitude,
        longitude=payload.longitude,
        organizer_id=current_user.id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("/{event_id}", response_model=EventWithCategories, summary="Get event details + categories")
def get_event(event_id: int, db: Session = Depends(get_db)):
    """Return event details plus its ticket categories."""
    ev = db.get(Event, event_id)
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    cats = db.scalars(
        select(TicketCategory).where(TicketCategory.event_id == ev.id)
    ).all()

    from app.schemas.event import CategoryPublic
    cat_out = [
        CategoryPublic(
            id=c.id,
            name=c.name,
            quota=c.quota,
            price=c.price,
            reserved=sum(1 for t in db.scalars(select(Ticket).where(Ticket.category_id == c.id, Ticket.status == "VALID"))),
            available=c.quota - sum(1 for t in db.scalars(select(Ticket).where(Ticket.category_id == c.id, Ticket.status == "VALID"))),
        )
        for c in cats
    ]

    from app.schemas.event import EventPublic
    return EventWithCategories(
        event=EventPublic(
            id=ev.id,
            title=ev.title,
            description=ev.description,
            venue=ev.venue,
            starts_at=ev.starts_at,
            is_outdoor=ev.is_outdoor,
            latitude=ev.latitude,
            longitude=ev.longitude,
            organizer_id=ev.organizer_id,
            created_at=ev.created_at,
        ),
        categories=cat_out,
    )