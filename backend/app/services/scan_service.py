"""Ticket retrieval and atomic QR check-in validation service."""

import hmac
from datetime import timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload

from app.models import Event, Ticket, TicketStatus, User, UserRole
from app.schemas.events import TicketRead
from app.schemas.scan import ScanResultResponse
from app.services import qr_service
from app.services.reservation_service import _to_ticket_read


def _error(status_code: int, code: str, message: str, **extra) -> HTTPException:
    detail = {"code": code, "message": message, **extra}
    return HTTPException(status_code=status_code, detail=detail)


def get_ticket_for_user(db: Session, ticket_id: int, current_user: User) -> TicketRead:
    """Return a ticket and its signed QR token only to the owner or that event's club organizer."""
    stmt = (
        select(Ticket)
        .options(
            joinedload(Ticket.event).joinedload(Event.club),
            joinedload(Ticket.category),
        )
        .where(Ticket.id == ticket_id)
    )
    ticket = db.execute(stmt).scalar_one_or_none()
    if ticket is None:
        raise _error(status.HTTP_404_NOT_FOUND, "TICKET_NOT_FOUND", "Ticket not found")

    is_owner = current_user.id == ticket.participant_id
    is_club_organizer = (
        current_user.role == UserRole.ORGANIZER
        and current_user.club_id == ticket.event.club_id
    )
    if not (is_owner or is_club_organizer):
        raise _error(
            status.HTTP_403_FORBIDDEN,
            "FORBIDDEN",
            "You do not have permission to view this ticket",
        )
    return _to_ticket_read(ticket)


def validate_and_consume_ticket(
    db: Session,
    *,
    token: str,
    scanner: User,
    expected_event_id: int | None = None,
) -> ScanResultResponse:
    """Verify QR HMAC signature, authorize club ownership, and atomically mark ticket USED.

    Never trusts payload fields for authorization or ticket status:
    1. Verifies HMAC-SHA256 signature with constant-time comparison.
    2. Loads the real Ticket row from PostgreSQL and cross-checks jti/event_id.
    3. Verifies scanner is an Organizer owning the event's club (403 otherwise).
    4. Checks expected_event_id if provided (409 WRONG_EVENT otherwise).
    5. Runs atomic UPDATE tickets SET status='USED', used_at=now() WHERE id=:id AND status='VALID'.
       - 1 row updated -> 200 ACCEPTED with server-generated used_at.
       - 0 rows updated -> 409 ALREADY_USED with the originally stored used_at.
    """
    try:
        payload = qr_service.verify_token(token)
    except qr_service.QRTokenError as exc:
        raise _error(status.HTTP_422_UNPROCESSABLE_ENTITY, exc.code, exc.message) from exc

    stmt = (
        select(Ticket)
        .options(
            joinedload(Ticket.event),
            joinedload(Ticket.category),
            joinedload(Ticket.participant),
        )
        .where(Ticket.id == payload["ticket_id"])
    )
    ticket = db.execute(stmt).scalar_one_or_none()
    if ticket is None:
        raise _error(status.HTTP_404_NOT_FOUND, "TICKET_NOT_FOUND", "Ticket not found")

    if not hmac.compare_digest(ticket.token_id, payload["jti"]) or ticket.event_id != payload[
        "event_id"
    ]:
        raise _error(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "INVALID_SIGNATURE",
            "QR token does not match the ticket record",
        )

    if scanner.role != UserRole.ORGANIZER or scanner.club_id != ticket.event.club_id:
        raise _error(
            status.HTTP_403_FORBIDDEN,
            "WRONG_CLUB",
            "You do not have permission to scan tickets for this club's event",
        )

    if expected_event_id is not None and ticket.event_id != expected_event_id:
        raise _error(
            status.HTTP_409_CONFLICT,
            "WRONG_EVENT",
            f"Ticket belongs to '{ticket.event.title}', not the selected event",
            ticket_event_id=ticket.event_id,
        )

    update_stmt = (
        update(Ticket)
        .where(Ticket.id == ticket.id, Ticket.status == TicketStatus.VALID)
        .values(status=TicketStatus.USED, used_at=func.now(), scanned_by=scanner.id)
        .returning(Ticket.used_at)
    )
    used_at = db.execute(update_stmt).scalar_one_or_none()

    if used_at is None:
        db.rollback()
        stored_used_at = db.execute(
            select(Ticket.used_at).where(Ticket.id == ticket.id)
        ).scalar_one_or_none()
        if stored_used_at is not None:
            utc_time = (
                stored_used_at.replace(tzinfo=timezone.utc)
                if stored_used_at.tzinfo is None
                else stored_used_at.astimezone(timezone.utc)
            )
            hhmm = utc_time.strftime("%H:%M")
            raise _error(
                status.HTTP_409_CONFLICT,
                "ALREADY_USED",
                f"Already scanned at {hhmm}",
                used_at=utc_time.isoformat(),
            )
        raise _error(
            status.HTTP_409_CONFLICT,
            "ALREADY_USED",
            "Ticket has already been scanned",
        )

    db.commit()
    utc_used_at = (
        used_at.replace(tzinfo=timezone.utc)
        if used_at.tzinfo is None
        else used_at.astimezone(timezone.utc)
    )
    return ScanResultResponse(
        code="ACCEPTED",
        message="Check-in confirmed",
        ticket_id=ticket.id,
        event_id=ticket.event_id,
        event_title=ticket.event.title,
        category_name=ticket.category.name,
        participant_name=ticket.participant.full_name,
        participant_email=ticket.participant.email,
        status=TicketStatus.USED,
        used_at=utc_used_at,
        scanned_by=scanner.id,
    )
