"""Pydantic schemas for QR check-in scanning."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.models.enums import TicketStatus


class ScanValidateRequest(BaseModel):
    token: str = Field(min_length=1, max_length=2048)
    event_id: int | None = Field(default=None, gt=0)


class ScanResultResponse(BaseModel):
    code: Literal["ACCEPTED"] = "ACCEPTED"
    message: str = "Check-in confirmed"
    ticket_id: int
    event_id: int
    event_title: str
    category_name: str
    participant_name: str
    participant_email: str
    status: TicketStatus
    used_at: datetime
    scanned_by: int
