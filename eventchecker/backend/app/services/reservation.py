"""Reservation business logic – atomic quota check + ticket creation."""

from sqlalchemy.orm import Session
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from typing import Optional

from app.models import User, Event, TicketCategory, Ticket
from app.schemas.ticket import ReservationRequest


def reserve_ticket(
    db: Session,
    *,
    participant: User,
    event: Event,
    category_id: int,
    qr_hmac_secret: str,
) -> dict:
    """
    Atomically reserve one ticket for a participant.

    Returns dict with keys:
        success: bool
        ticket: TicketPublic (or None)
        detail: str
        qr_token: str (if success)
    """
    # 1. Lock the category row for update (prevents race conditions)
    stmt = select(TicketCategory).where(
        TicketCategory.id == category_id,
        TicketCategory.event_id == event.id,
    ).with_for_update()
    category = db.scalar(stmt)
    if not category:
        return {"success": False, "detail": "Category not found or does not belong to this event.", "qr_token": None}

    # 2. Check quota – reserved_count must be < quota
    # (We store a reserved_count column on TicketCategory for speed;
    #  alternatively, count tickets transactionally.)
    # For this prototype we simply count tickets:
    reserved_qty = db.scalar(
        select(func.count(Ticket.id)).where(
            Ticket.category_id == category.id,
            Ticket.status == "VALID",
        )
    )
    if reserved_qty >= category.quota:
        return {
            "success": False,
            "detail": "Quota full – no more tickets available.",
            "qr_token": None,
        }

    # 3. Check one-ticket-per-user-per-event rule
    existing = db.scalar(
        select(Ticket).where(
            Ticket.participant_id == participant.id,
            Ticket.event_id == event.id,
        )
    )
    if existing:
        return {
            "success": False,
            "detail": "You already have a ticket for this event.",
            "qr_token": None,
        }

    # 4. Create the ticket with a VALID status and HMAC‑signed token
    from app.services.qr import make_qr_payload
    token_str = make_qr_payload(ticket_id=0, event_id=event.id, secret=qr_hmac_secret)  # placeholder – we'll set the real ticket id after commit

    # Actually, let's create the ticket first, then sign. We need the ticket.id for the QR.
    # So let's insert the ticket, commit, then sign.
    new_ticket = Ticket(
        event_id=event.id,
        category_id=category.id,
        participant_id=participant.id,
        status="VALID",
        # token_id will be filled after signing; we store a placeholder for now
        token_id="",  # <-- will be updated after signing
    )
    db.add(new_ticket)

    # Increment the reserved counter (we'll just count; in production use a dedicated column)
    # For this prototype we rely on the UNIQUE(participant_id, event_id) constraint + quota check above.

    try:
        db.commit()
        db.refresh(new_ticket)
    except IntegrityError as e:
        db.rollback()
        return {"success": False, "detail": f"Database error: {str(e)}", "qr_token": None}

    # 5. Now sign the QR token with the real ticket id
    from app.models import Ticket as TicketModel
    real_ticket = db.get(TicketModel, new_ticket.id)
    qr_token = make_qr_payload(ticket_id=real_ticket.id, event_id=event.id, secret=qr_hmac_secret)

    # Update the token_id on the ticket
    real_ticket.token_id = qr_token
    db.commit()

    # 6. Return success with QR token
    from app.schemas.ticket import TicketPublic
    ticket_out = TicketPublic(
        id=real_ticket.id,
        event_id=real_ticket.event_id,
        category_id=real_ticket.category_id,
        participant_id=real_ticket.participant_id,
        status=real_ticket.status,
        token_id=real_ticket.token_id,
        created_at=real_ticket.created_at,
        used_at=real_ticket.used_at,
    )

    return {
        "success": True,
        "ticket": ticket_out,
        "detail": "Reservation successful.",
        "qr_token": qr_token,
    }