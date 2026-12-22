"""HTTP routes for the participation dashboard (thin layer delegating to services)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import require_admin, require_organizer, require_organizer_or_admin
from app.models import User
from app.schemas.dashboard import AdminDashboard, ClubDashboard, EventDashboard
from app.services import dashboard_service

dashboard_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@dashboard_router.get("/admin", response_model=AdminDashboard)
def get_admin_dashboard(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminDashboard:
    """Admin read-only comparison of participation across all clubs."""
    return dashboard_service.get_admin_dashboard(db)


@dashboard_router.get("/club", response_model=ClubDashboard)
def get_club_dashboard(
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> ClubDashboard:
    """Organizer dashboard for their own club only."""
    return dashboard_service.get_club_dashboard(db, current_user)


@dashboard_router.get("/events/{event_id}", response_model=EventDashboard)
def get_event_dashboard(
    event_id: int,
    current_user: User = Depends(require_organizer_or_admin),
    db: Session = Depends(get_db),
) -> EventDashboard:
    """Per-event participation by ticket category (owner organizer or admin)."""
    return dashboard_service.get_event_dashboard(db, current_user, event_id)
