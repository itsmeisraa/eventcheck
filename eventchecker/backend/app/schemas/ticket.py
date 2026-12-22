"""Pydantic schemas for Ticket model."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class TicketCreate(BaseModel):
    category_id: int


class TicketPublic(BaseModel):
    id: int
    event_id: int
    category_id: int
    participant_id: int
    status: str  # "VALID" or "USED"
    token_id: str  # the HMAC payload (truncated for display)
    created_at: datetime
    used_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class QRCodePayload(BaseModel):
    """Payload that gets HMAC-signed and placed inside the QR code."""
    ticket_id: int
    event_id: int
    jti: str  # unique token identifier
    issued_at: datetime
    version: int = 1


class QRCodeDisplay(BaseModel):
    """Frontend‑only: the token string that goes into the QR image."""
    token: str  # URL-safe Base64 encoded payload + signature


class ReservationRequest(BaseModel):
    """Request body for POST /events/{event_id}/reservations."""
    category_id: int = Field(..., gt=0)