"""HTTP routes for clubs, events, ticket categories, and atomic ticket reservations."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import get_current_user, require_organizer, require_roles
from app.models import EventType, User, UserRole
from app.schemas.events import (
    ClubRead,
    EventCreate,
    EventRead,
    EventReservationRow,
    ReservationCreate,
    TicketCategoryCreate,
    TicketCategoryRead,
    TicketCategoryUpdate,
    TicketRead,
)
from app.services import event_service, reservation_service

clubs_router = APIRouter(prefix="/clubs", tags=["Clubs"])
events_router = APIRouter(prefix="/events", tags=["Events"])
me_router = APIRouter(prefix="/me", tags=["My Tickets"])


@clubs_router.get("", response_model=list[ClubRead])
def list_clubs(db: Session = Depends(get_db)) -> list[ClubRead]:
    return [ClubRead.model_validate(c) for c in event_service.list_clubs(db)]


@events_router.get("", response_model=list[EventRead])
def list_events(
    club_id: int | None = Query(default=None, gt=0),
    event_type: EventType | None = Query(default=None),
    upcoming_only: bool = Query(default=False),
    q: str | None = Query(default=None, max_length=120),
    db: Session = Depends(get_db),
) -> list[EventRead]:
    events = event_service.list_events(
        db,
        club_id=club_id,
        event_type=event_type,
        upcoming_only=upcoming_only,
        q=q,
    )
    return [EventRead.model_validate(e) for e in events]


@events_router.get("/{event_id}", response_model=EventRead)
def get_event(event_id: int, db: Session = Depends(get_db)) -> EventRead:
    event = event_service.get_event_by_id(db, event_id)
    return EventRead.model_validate(event)


@events_router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> EventRead:
    event = event_service.create_event(db, current_user, payload)
    return EventRead.model_validate(event)


@events_router.post(
    "/{event_id}/categories",
    response_model=TicketCategoryRead,
    status_code=status.HTTP_201_CREATED,
)
def create_category(
    event_id: int,
    payload: TicketCategoryCreate,
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> TicketCategoryRead:
    category = event_service.create_category(db, current_user, event_id, payload)
    return TicketCategoryRead.model_validate(category)


@events_router.patch(
    "/{event_id}/categories/{category_id}",
    response_model=TicketCategoryRead,
)
def update_category(
    event_id: int,
    category_id: int,
    payload: TicketCategoryUpdate,
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> TicketCategoryRead:
    category = event_service.update_category(db, current_user, event_id, category_id, payload)
    return TicketCategoryRead.model_validate(category)


@events_router.post(
    "/{event_id}/reservations",
    response_model=TicketRead,
    status_code=status.HTTP_201_CREATED,
)
def reserve_ticket(
    event_id: int,
    payload: ReservationCreate,
    current_user: User = Depends(require_roles(UserRole.PARTICIPANT)),
    db: Session = Depends(get_db),
) -> TicketRead:
    return reservation_service.reserve_ticket(
        db,
        event_id=event_id,
        category_id=payload.category_id,
        participant=current_user,
    )


@events_router.get(
    "/{event_id}/reservations",
    response_model=list[EventReservationRow],
)
def list_event_reservations(
    event_id: int,
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> list[EventReservationRow]:
    return reservation_service.list_event_reservations(
        db,
        event_id=event_id,
        organizer=current_user,
    )


@me_router.get("/tickets", response_model=list[TicketRead])
def list_my_tickets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TicketRead]:
    return reservation_service.list_my_tickets(db, current_user)
