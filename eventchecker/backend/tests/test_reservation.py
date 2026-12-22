"""Unit tests for EventCheck reservation logic."""

import pytest
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.models import User, Event, TicketCategory, Ticket
from app.schemas.ticket import ReservationRequest


def test_valid_reservation_creates_ticket(session_with_data: Session, organiser: User, participant: User) -> None:
    """A participant with no existing ticket can reserve when quota is available."""
    from app.services.reservation import reserve_ticket

    # Create an event + category first
    event = Event(
        title="Test Event",
        description="",
        venue="Test Venue",
        starts_at=datetime.now(),
        is_outdoor=False,
        organizer_id=organiser.id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    category = TicketCategory(event_id=event.id, name="Standard", quota=10)
    db.add(category)
    db.commit()

    # Reserve
    result = reserve_ticket(
        session_with_data,
        participant=participant,
        event=event,
        category_id=category.id,
        qr_hmac_secret="test-secret",
    )
    assert result["success"] is True
    assert result["ticket"] is not None
    # Verify ticket was created with VALID status
    ticket = db.scalar(
        select(Ticket).where(Ticket.id == result["ticket"].id)
    )
    assert ticket is not None
    assert ticket.status == "VALID"
    assert ticket.participant_id == participant.id


def test_quota_full_rejection(session_with_data: Session, organiser: User, participant: User) -> None:
    """Reservation rejected when category quota is full."""
    from app.services.reservation import reserve_ticket

    event = Event(
        title="Full Event",
        description="",
        venue="Test Venue",
        starts_at=datetime.now(),
        is_outdoor=False,
        organizer_id=organiser.id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    category = TicketCategory(event_id=event.id, name="Standard", quota=1)
    db.add(category)
    db.commit()

    # Reserve the only ticket
    reserve_ticket(
        session_with_data,
        participant=participant,
        event=event,
        category_id=category.id,
        qr_hmac_secret="test-secret",
    )

    # Try again – should fail
    result = reserve_ticket(
        session_with_data,
        participant=participant,
        event=event,
        category_id=category.id,
        qr_hmac_secret="test-secret",
    )
    assert result["success"] is False
    assert "Quota full" in result["detail"]


def test_duplicate_reservation_rejection(session_with_data: Session, organiser: User, participant: User) -> None:
    """A participant cannot reserve two tickets for the same event."""
    from app.services.reservation import reserve_ticket

    event = Event(
        title="Dup Event",
        description="",
        venue="Test Venue",
        starts_at=datetime.now(),
        is_outdoor=False,
        organizer_id=organiser.id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    category = TicketCategory(event_id=event.id, name="Standard", quota=50)
    db.add(category)
    db.commit()

    # First reservation succeeds
    reserve_ticket(
        session_with_data,
        participant=participant,
        event=event,
        category_id=category.id,
        qr_hmac_secret="test-secret",
    )

    # Second should be rejected
    result = reserve_ticket(
        session_with_data,
        participant=participant,
        event=event,
        category_id=category.id,
        qr_hmac_secret="test-secret",
    )
    assert result["success"] is False
    assert "already have a ticket" in result["detail"].lower()


def test_hmac_signature_verification() -> None:
    """Test that HMAC signatures can be signed and verified."""
    from app.services.qr import sign_payload, unsign_payload

    secret = "test-secret-key"
    payload = {"ticket_id": 42, "event_id": 1, "jti": "test-jti", "issued_at": "2024-01-01T00:00:00", "version": 1}
    
    token = sign_payload(payload, secret)
    recovered = unsign_payload(token, secret)
    
    assert recovered == payload


def test_tampered_token_rejected() -> None:
    """Tampered HMAC signature should be rejected."""
    from app.services.qr import sign_payload, unsign_payload

    secret = "test-secret-key"
    payload = {"ticket_id": 42, "event_id": 1, "jti": "test-jti", "issued_at": "2024-01-01T00:00:00", "version": 1}
    
    token = sign_payload(payload, secret)
    # Tamper with the payload
    tampered = token[:-5] + "XXXXX"
    
    try:
        unsign_payload(tampered, secret)
        assert False, "Should have raised ValueError"
    except ValueError:
        pass  # Expected