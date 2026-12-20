"""Domain enums shared across models, schemas, and services."""

from enum import StrEnum


class UserRole(StrEnum):
    PARTICIPANT = "PARTICIPANT"
    ORGANIZER = "ORGANIZER"
    ADMIN = "ADMIN"


class EventType(StrEnum):
    HACKATHON = "HACKATHON"
    CTF = "CTF"
    DATATHON = "DATATHON"
    TRIP = "TRIP"
    HIKE = "HIKE"
    OTHER = "OTHER"


class TicketStatus(StrEnum):
    VALID = "VALID"
    USED = "USED"


class ExpenseCategory(StrEnum):
    VENUE = "VENUE"
    FOOD = "FOOD"
    SWAG = "SWAG"
    PRIZES = "PRIZES"
    TRANSPORT = "TRANSPORT"
    EQUIPMENT = "EQUIPMENT"
    MARKETING = "MARKETING"
    OTHER = "OTHER"
