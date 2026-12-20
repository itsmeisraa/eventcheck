"""HMAC-SHA256 QR token signing and constant-time verification (backend-only secret)."""

import base64
import binascii
import hashlib
import hmac
import json
from datetime import timezone
from typing import Any

from app.core.config import get_settings
from app.models import Ticket

TOKEN_VERSION = 1
_REQUIRED_KEYS = frozenset({"ticket_id", "event_id", "jti", "issued_at", "version"})


class QRTokenError(ValueError):
    """Structured error raised when a QR token cannot be verified."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(encoded: str) -> bytes:
    padding = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode((encoded + padding).encode("ascii"))


def _resolve_secret(secret: str | None) -> bytes:
    value = secret if secret is not None else get_settings().qr_hmac_secret
    return value.encode("utf-8")


def _sign_bytes(payload_b64: str, secret_bytes: bytes) -> str:
    digest = hmac.new(secret_bytes, payload_b64.encode("ascii"), hashlib.sha256).digest()
    return _b64url_encode(digest)


def create_token(ticket: Ticket, *, secret: str | None = None) -> str:
    """Create a deterministic HMAC-SHA256 signed token formatted as 'payload.signature'."""
    issued_at = ticket.issued_at
    if issued_at.tzinfo is None:
        issued_at = issued_at.replace(tzinfo=timezone.utc)
    else:
        issued_at = issued_at.astimezone(timezone.utc)

    payload: dict[str, Any] = {
        "ticket_id": ticket.id,
        "event_id": ticket.event_id,
        "jti": ticket.token_id,
        "issued_at": issued_at.isoformat(),
        "version": TOKEN_VERSION,
    }
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=True)
    payload_b64 = _b64url_encode(canonical.encode("utf-8"))
    signature_b64 = _sign_bytes(payload_b64, _resolve_secret(secret))
    return f"{payload_b64}.{signature_b64}"


def verify_token(token: str, *, secret: str | None = None) -> dict[str, Any]:
    """Verify HMAC-SHA256 signature (constant-time) and validate payload structure."""
    if not isinstance(token, str) or not token.strip():
        raise QRTokenError("MALFORMED_TOKEN", "QR token is missing or empty")

    parts = token.strip().split(".")
    if len(parts) != 2 or not parts[0] or not parts[1]:
        raise QRTokenError("MALFORMED_TOKEN", "QR token must have format 'payload.signature'")

    payload_b64, provided_sig_b64 = parts
    expected_sig_b64 = _sign_bytes(payload_b64, _resolve_secret(secret))

    if not hmac.compare_digest(expected_sig_b64, provided_sig_b64):
        raise QRTokenError("INVALID_SIGNATURE", "QR token signature is invalid")

    try:
        payload_bytes = _b64url_decode(payload_b64)
        payload = json.loads(payload_bytes.decode("utf-8"))
    except (binascii.Error, UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
        raise QRTokenError("MALFORMED_TOKEN", "QR token payload could not be decoded") from exc

    if not isinstance(payload, dict) or not _REQUIRED_KEYS.issubset(payload.keys()):
        raise QRTokenError("MALFORMED_TOKEN", "QR token payload is missing required fields")

    if payload.get("version") != TOKEN_VERSION:
        raise QRTokenError("UNSUPPORTED_VERSION", "QR token version is not supported")

    if (
        not isinstance(payload["ticket_id"], int)
        or isinstance(payload["ticket_id"], bool)
        or not isinstance(payload["event_id"], int)
        or isinstance(payload["event_id"], bool)
        or not isinstance(payload["jti"], str)
        or not payload["jti"]
        or not isinstance(payload["issued_at"], str)
    ):
        raise QRTokenError("MALFORMED_TOKEN", "QR token payload contains invalid field types")

    return payload
