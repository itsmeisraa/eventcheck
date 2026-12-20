"""Pydantic schemas for clubs, events, ticket categories, and reservations."""

from datetime import datetime, timezone

from pydantic import BaseModel, ConfigDict, Field, computed_field, model_validator

from app.models.enums import EventType, TicketStatus


class ClubRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: str
    color: str


class TicketCategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=64)
    quota: int = Field(ge=0, le=100_000)


class TicketCategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=64)
    quota: int | None = Field(default=None, ge=0, le=100_000)


class TicketCategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    name: str
    quota: int
    reserved_count: int
    created_at: datetime

    @computed_field
    @property
    def remaining(self) -> int:
        return max(self.quota - self.reserved_count, 0)


class EventCreate(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(default="", max_length=5000)
    event_type: EventType = EventType.OTHER
    venue: str = Field(min_length=2, max_length=200)
    starts_at: datetime
    ends_at: datetime | None = None
    is_outdoor: bool = False
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    club_id: int | None = None

    @model_validator(mode="after")
    def validate_schedule_and_coords(self) -> "EventCreate":
        starts = self.starts_at
        if starts.tzinfo is None:
            starts = starts.replace(tzinfo=timezone.utc)
            self.starts_at = starts
        if starts <= datetime.now(timezone.utc):
            raise ValueError("starts_at must be in the future")

        if self.ends_at is not None:
            ends = self.ends_at
            if ends.tzinfo is None:
                ends = ends.replace(tzinfo=timezone.utc)
                self.ends_at = ends
            if ends < starts:
                raise ValueError("ends_at must be greater than or equal to starts_at")

        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must both be provided or both omitted")
        return self


class EventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    club_id: int
    title: str
    description: str
    event_type: EventType
    venue: str
    starts_at: datetime
    ends_at: datetime | None
    is_outdoor: bool
    latitude: float | None
    longitude: float | None
    created_by: int | None
    created_at: datetime
    club: ClubRead
    categories: list[TicketCategoryRead] = Field(default_factory=list)

    @computed_field
    @property
    def total_quota(self) -> int:
        return sum(c.quota for c in self.categories)

    @computed_field
    @property
    def total_reserved(self) -> int:
        return sum(c.reserved_count for c in self.categories)

    @computed_field
    @property
    def total_remaining(self) -> int:
        return max(self.total_quota - self.total_reserved, 0)


class ReservationCreate(BaseModel):
    category_id: int = Field(gt=0)


class TicketRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    category_id: int
    participant_id: int
    token_id: str
    qr_token: str | None = None
    status: TicketStatus
    issued_at: datetime
    used_at: datetime | None = None
    event_title: str
    event_venue: str
    event_starts_at: datetime
    event_type: EventType
    club_id: int
    club_name: str
    club_color: str
    category_name: str


class EventReservationRow(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    ticket_id: int
    event_id: int
    category_id: int
    category_name: str
    participant_id: int
    participant_name: str
    participant_email: str
    status: TicketStatus
    issued_at: datetime
    used_at: datetime | None = None
