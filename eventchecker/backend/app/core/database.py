"""SQLAlchemy ORM models and engine for EventCheck."""

from sqlalchemy import create_engine, Column, Integer, String, DateTime, Boolean, CheckConstraint, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session, relationship
from sqlalchemy.sql import func
from typing import Generator

from app.core.config import get_settings

settings = get_settings()
engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
Base = declarative_base()


# ---------------------------------------------------------------
# ORM models
# ---------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(200), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)  # "ORGANIZER" or "PARTICIPANT"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    organized_events = relationship("Event", back_populates="organizer", cascade="all, delete-orphan")
    tickets_as_participant = relationship("Ticket", back_populates="participant", foreign_keys="Ticket.participant_id")


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(String(500), nullable=True)
    venue = Column(String(300), nullable=True)
    starts_at = Column(DateTime(timezone=True), nullable=False)
    is_outdoor = Column(Boolean, nullable=False, default=False)
    latitude = Column(String(50), nullable=True)  # for Open-Meteo
    longitude = Column(String(50), nullable=True)

    organizer_id = Column(Integer, ForeignKey("users.id"))
    organizer = relationship("User", back_populates="organized_events")
    categories = relationship("TicketCategory", back_populates="event", cascade="all, delete-orphan")


class TicketCategory(Base):
    __tablename__ = "ticket_categories"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"))
    name = Column(String(50), nullable=False)  # e.g. "Standard", "Student", "Staff"
    quota = Column(Integer, nullable=False)  # hard upper limit
    price = Column(String(20), nullable=True)  # optional

    event = relationship("Event", back_populates="categories")
    tickets = relationship("Ticket", back_populates="category", cascade="all, delete-orphan")


class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"))
    category_id = Column(Integer, ForeignKey("ticket_categories.id"))
    participant_id = Column(Integer, ForeignKey("users.id"))
    status = Column(String(20), nullable=False)  # "VALID" or "USED"
    token_id = Column(String(255), unique=True, nullable=False, index=True)  # HMAC payload
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    used_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    event = relationship("Event", back_populates="tickets")
    category = relationship("TicketCategory", back_populates="tickets")
    participant = relationship("User", back_populates="tickets_as_participant", foreign_keys="Ticket.participant_id")


# Keep a reserved counter on the category for fast quota checks
class TicketCategoryWithCounter(TicketCategory):
    __tablename__ = "ticket_categories"
    __mapper_args__ = {
        "polymorphic_identity": "ticket_category_with_counter"
    }
    # We'll just use the reserved_count approach via events/services, not a separate model


# ---------------------------------------------------------------
# Session helper
# ---------------------------------------------------------------
def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()