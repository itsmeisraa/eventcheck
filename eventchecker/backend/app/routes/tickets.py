"""Ticket reservation routes – participant reserves, own ticket view."""

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import User, Event, TicketCategory
from app.schemas.ticket import ReservationRequest, TicketPublic, QRCodeDisplay
from app.services.auth import get_current_user
from app.services.reservation import reserve_ticket
from app.services.qr import make_qr_token
from app.core.config import get_settings


router = APIRouter(prefix="/tickets", tags=["tickets"])


@router.post("/reserve/{event_id}", summary="Reserve one ticket for an event")
def reserve(
    event_id: int,
    payload: ReservationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Participant reserves one ticket in a category."""
    if current_user.role != "PARTICIPANT":
        raise HTTPException(status_code=403, detail="Only participants can reserve tickets")

    event = db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    result = reserve_ticket(
        db=db,
        participant=current_user,
        event=event,
        category_id=payload.category_id,
        qr_hmac_secret=settings.QR_HMAC_SECRET,  # type: ignore[name-defined]
    )

    if not result["success"]:
        raise HTTPException(status_code=409, detail=result["detail"])

    # Return ticket + QR code token
    from app.schemas.ticket import TicketPublic
    return {
        "ticket": result["ticket"],
        "qr_code": result["qr_token"],  # frontend displays this in a QR image
        "detail": result["detail"],
    }