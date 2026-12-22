"""Pydantic schemas for QR-code signing / validation."""

import base64
import hmac
import hashlib
import json
from typing import Dict, Any
from datetime import datetime, timezone


def sign_payload(payload: Dict[str, Any], secret: str) -> str:
    """Serialize payload + HMAC-SHA256 signature, return URL-safe Base64 string."""
    # 1. Consistent serialization – sort keys, deterministic JSON
    payload_bytes = json.dumps(payload, sort_keys=True).encode("utf-8")
    # 2. Compute HMAC
    signature = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
    # 3. Combine payload + "|" + signature, then URL-safe Base64
    combined = f"{payload_bytes.decode()}|{signature}"
    return base64.urlsafe_b64encode(combined.encode("utf-8")).decode("utf-8")


def unsign_payload(token: str, secret: str) -> Dict[str, Any]:
    """Verify HMAC signature and return the original payload dict."""
    # 1. Decode Base64
    combined = base64.urlsafe_b64decode(token.encode("utf-8")).decode("utf-8")
    # 2. Split payload | signature
    payload_str, signature = combined.rsplit("|", 1)
    # 3. Re‑compute HMAC and compare in constant time
    payload_bytes = payload_str.encode("utf-8")
    expected = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise ValueError("Invalid HMAC signature")
    # 4. Parse payload JSON
    return json.loads(payload_str)


# Helper: create a QR payload dict
def make_qr_payload(ticket_id: int, event_id: int, secret: str) -> str:
    """Build the HMAC‑signed token string for a ticket's QR code."""
    payload = {
        "ticket_id": ticket_id,
        "event_id": event_id,
        "jti": f"evtcheck-{ticket_id}-{int(datetime.now(timezone.utc).timestamp())}",
        "issued_at": datetime.now(timezone.utc).isoformat(),
        "version": 1,
    }
    return sign_payload(payload, secret)