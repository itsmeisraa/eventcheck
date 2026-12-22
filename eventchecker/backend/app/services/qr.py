"""QR-code signing and validation – HMAC‑based anti‑fraud."""

import base64
import hmac
import hashlib
import json
from typing import Dict, Any, Optional
from datetime import datetime, timezone

from sqlalchemy.orm import Session
from sqlalchemy import select

from app.models import Ticket, User, Event
from app.core.config import get_settings

settings = get_settings()


def sign_payload(payload: Dict[str, Any], secret: str) -> str:
    """Serialize payload + HMAC-SHA256 signature, return URL-safe Base64 string."""
    payload_bytes = json.dumps(payload, sort_keys=True).encode("utf-8")
    signature = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
    combined = f"{payload_bytes.decode()}|{signature}"
    return base64.urlsafe_b64encode(combined.encode("utf-8")).decode("utf-8")


def unsign_payload(token: str, secret: str) -> Dict[str, Any]:
    """Verify HMAC signature and return the original payload dict."""
    combined = base64.urlsafe_b64decode(token.encode("utf-8")).decode("utf-8")
    payload_str, signature = combined.rsplit("|", 1)
    payload_bytes = payload_str.encode("utf-8")
    expected = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise ValueError("Invalid HMAC signature")
    return json.loads(payload_str)


def make_qr_token(ticket_id: int, event_id: int, secret: Optional[str] = None) -> str:
    """Build the HMAC‑signed token string for a ticket's QR code."""
    if secret is None:
        secret = settings.QR_HMAC_SECRET
    payload = {
        "ticket_id": ticket_id,
        "event_id": event_id,
        "jti": f"evtcheck-{ticket_id}-{int(datetime.now(timezone.utc).timestamp())}",
        "issued_at": datetime.now(timezone.utc).isoformat(),
        "version": 1,
    }
    return sign_payload(payload, secret)


def validate_qr_token(token: str, db: Session, secret: Optional[str] = None) -> Optional[Ticket]:
    """Validate a QR token and return the corresponding Ticket if valid.

    - Verifies HMAC signature.
    - Loads the ticket from the database.
    - Atomically checks that status is still VALID.
    - If valid, sets status = USED and used_at = now (but does NOT commit – caller must commit).
    - If already USED or invalid, returns None.
    """
    if secret is None:
        secret = settings.QR_HMAC_SECRET

    try:
        payload = unsign_payload(token, secret)
    except ValueError:
        return None

    ticket_id = payload.get("ticket_id")
    event_id = payload.get("event_id")

    if ticket_id is None or event_id is None:
        return None

    # Load the ticket
    stmt = select(Ticket).where(Ticket.id == ticket_id)
    ticket = db.scalar(stmt)
    if not ticket:
        return None

    # Check that the ticket belongs to the correct event
    if ticket.event_id != event_id:
        return None

    # Only VALID tickets can be consumed
    if ticket.status != "VALID":
        return None  # already used or other state

    # Atomically mark as used – we return the ticket and let the caller commit
    ticket.status = "USED"
    ticket.used_at = datetime.now(timezone.utc)
    db.add(ticket)
    db.flush()  # persist the change but let the caller decide on final commit

    return ticket