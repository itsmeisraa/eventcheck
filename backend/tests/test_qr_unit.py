"""Pure unit tests for HMAC-SHA256 QR token signing and constant-time verification."""

import base64
import json
from datetime import UTC, datetime

import pytest

from app.models import Ticket, TicketStatus
from app.services import qr_service
from app.services.qr_service import QRTokenError


def _make_ticket(ticket_id: int = 42, event_id: int = 7, jti: str = "jti-abc-123") -> Ticket:
    return Ticket(
        id=ticket_id,
        event_id=event_id,
        category_id=1,
        participant_id=9,
        token_id=jti,
        status=TicketStatus.VALID,
        issued_at=datetime(2026, 12, 20, 12, 30, 0, tzinfo=UTC),
    )


def test_valid_token_roundtrip_and_determinism() -> None:
    ticket = _make_ticket()
    secret = "super-secret-qr-key-unit-test"

    token_1 = qr_service.create_token(ticket, secret=secret)
    token_2 = qr_service.create_token(ticket, secret=secret)

    assert token_1 == token_2
    assert "." in token_1
    assert secret not in token_1

    payload = qr_service.verify_token(token_1, secret=secret)
    assert payload == {
        "ticket_id": 42,
        "event_id": 7,
        "jti": "jti-abc-123",
        "issued_at": "2026-12-20T12:30:00+00:00",
        "version": 1,
    }


def test_tampered_payload_rejected() -> None:
    ticket = _make_ticket()
    secret = "super-secret-qr-key-unit-test"
    token = qr_service.create_token(ticket, secret=secret)
    payload_b64, sig_b64 = token.split(".")

    # Forge ticket_id while reusing original signature
    raw = json.loads(base64.urlsafe_b64decode(payload_b64 + "=" * (-len(payload_b64) % 4)))
    raw["ticket_id"] = 999
    forged_b64 = (
        base64.urlsafe_b64encode(
            json.dumps(raw, sort_keys=True, separators=(",", ":")).encode("utf-8")
        )
        .rstrip(b"=")
        .decode("ascii")
    )

    with pytest.raises(QRTokenError) as exc_info:
        qr_service.verify_token(f"{forged_b64}.{sig_b64}", secret=secret)
    assert exc_info.value.code == "INVALID_SIGNATURE"


def test_tampered_signature_rejected() -> None:
    ticket = _make_ticket()
    secret = "super-secret-qr-key-unit-test"
    token = qr_service.create_token(ticket, secret=secret)
    payload_b64, sig_b64 = token.split(".")
    flipped = ("A" if sig_b64[0] != "A" else "B") + sig_b64[1:]

    with pytest.raises(QRTokenError) as exc_info:
        qr_service.verify_token(f"{payload_b64}.{flipped}", secret=secret)
    assert exc_info.value.code == "INVALID_SIGNATURE"


def test_wrong_secret_rejected() -> None:
    ticket = _make_ticket()
    token = qr_service.create_token(ticket, secret="secret-one")

    with pytest.raises(QRTokenError) as exc_info:
        qr_service.verify_token(token, secret="secret-two")
    assert exc_info.value.code == "INVALID_SIGNATURE"


@pytest.mark.parametrize(
    "bad_token",
    [
        "",
        "   ",
        "no-dot-separator",
        "a.b.c",
        ".missing-payload",
        "missing-sig.",
    ],
)
def test_malformed_tokens_rejected(bad_token: str) -> None:
    with pytest.raises(QRTokenError) as exc_info:
        qr_service.verify_token(bad_token, secret="any-secret")
    assert exc_info.value.code == "MALFORMED_TOKEN"


def test_unsupported_version_rejected() -> None:
    secret = "version-test-secret"
    bad_payload = {
        "ticket_id": 1,
        "event_id": 1,
        "jti": "abc",
        "issued_at": "2026-12-20T12:00:00+00:00",
        "version": 99,
    }
    payload_b64 = (
        base64.urlsafe_b64encode(
            json.dumps(bad_payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
        )
        .rstrip(b"=")
        .decode("ascii")
    )
    sig_b64 = qr_service._sign_bytes(payload_b64, secret.encode("utf-8"))

    with pytest.raises(QRTokenError) as exc_info:
        qr_service.verify_token(f"{payload_b64}.{sig_b64}", secret=secret)
    assert exc_info.value.code == "UNSUPPORTED_VERSION"
