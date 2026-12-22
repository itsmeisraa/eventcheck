"""Pytest fixtures for EventCheck tests."""

from datetime import datetime, timedelta, timezone

import pytest
from passlib.context import CryptContext

from app.models import User, Event, TicketCategory, Ticket
from app.core.database import Base, engine, get_db
from app.schemas.user import UserCreate


# -- Session-scoped DB setup --
@pytest.fixture(scope="session", autouse=True)
def setup_db():
    """Create all tables once per test session."""
    Base.metadata.create_all(bind=engine)
    yield
    # No teardown needed for in-memory or persistent DB as managed by user


@pytest.fixture(scope="function")
def db_session() -> Session:
    """Provide a transactional DB session for each test."""
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        yield db
    finally:
        db.rollback()
        db.close()


@pytest.fixture(scope="function")
def organiser(db_session: Session) -> User:
    """Create an organizer user for each test."""
    pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user = User(
        name="Test Organizer",
        email="organizer@example.test",
        password_hash=pwd.hash("Organizer123"),
        role="ORGANIZER",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture(scope="function")
def participant(db_session: Session) -> User:
    """Create a participant user for each test."""
    pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user = User(
        name="Test Participant",
        email="participant@example.test",
        password_hash=pwd.hash("Participant123"),
        role="PARTICIPANT",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user