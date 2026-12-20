"""HTTP routes for viewing individual tickets and validating QR check-ins."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import get_current_user, require_organizer
from app.models import User
from app.schemas.events import TicketRead
from app.schemas.scan import ScanResultResponse, ScanValidateRequest
from app.services import scan_service

tickets_router = APIRouter(prefix="/tickets", tags=["Tickets"])
scan_router = APIRouter(prefix="/scan", tags=["Scanner"])


@tickets_router.get("/{ticket_id}", response_model=TicketRead)
def get_ticket(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TicketRead:
    return scan_service.get_ticket_for_user(db, ticket_id, current_user)


@scan_router.post("/validate", response_model=ScanResultResponse)
def validate_scan(
    payload: ScanValidateRequest,
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> ScanResultResponse:
    return scan_service.validate_and_consume_ticket(
        db,
        token=payload.token,
        scanner=current_user,
        expected_event_id=payload.event_id,
    )
