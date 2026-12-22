"""Pytest fixtures backed by a real PostgreSQL test database (TEST_DATABASE_URL)."""

# ruff: noqa: E402

import os
from collections.abc import Generator
from datetime import UTC, datetime, timedelta

_ORIGINAL_DATABASE_URL = os.environ.get("DATABASE_URL")
if os.environ.get("TEST_DATABASE_URL"):
    # Point the app settings/engine at the isolated test database before any app import.
    os.environ["DATABASE_URL"] = os.environ["TEST_DATABASE_URL"]

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from alembic import command
from app.core.config import normalize_database_url
from app.core.database import get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models import Club, Event, EventType, TicketCategory, User, UserRole

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TABLES_TO_TRUNCATE = "tickets, ticket_categories, events, users, clubs"


def _get_test_database_url() -> str:
    raw = os.environ.get("TEST_DATABASE_URL")
    if not raw:
        pytest.skip(
            "TEST_DATABASE_URL is required for PostgreSQL integration tests. "
            "Example: postgresql+psycopg://eventtracker:secret@localhost:5432/eventtracker_test"
        )
    url = normalize_database_url(raw)
    if not url.startswith("postgresql"):
        pytest.fail(
            f"TEST_DATABASE_URL must point to PostgreSQL (got {url.split(':', 1)[0]}). "
            "SQLite is not allowed for reservation concurrency tests."
        )
    if _ORIGINAL_DATABASE_URL and normalize_database_url(_ORIGINAL_DATABASE_URL) == url:
        pytest.fail("Refusing to run tests: TEST_DATABASE_URL equals DATABASE_URL.")
    return url


@pytest.fixture(scope="session")
def pg_engine():
    """Run Alembic migrations once against the isolated PostgreSQL test database."""
    test_url = _get_test_database_url()
    os.environ["DATABASE_URL"] = test_url

    alembic_cfg = Config(os.path.join(BACKEND_DIR, "alembic.ini"))
    alembic_cfg.set_main_option("script_location", os.path.join(BACKEND_DIR, "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", test_url.replace("%", "%%"))
    command.upgrade(alembic_cfg, "head")

    engine = create_engine(test_url, pool_pre_ping=True, pool_size=15, max_overflow=10)
    yield engine
    engine.dispose()


@pytest.fixture(scope="session")
def session_factory(pg_engine):
    return sessionmaker(bind=pg_engine, autoflush=False, autocommit=False, expire_on_commit=False)


@pytest.fixture
def clean_database(pg_engine) -> Generator[None, None, None]:
    """Truncate all tables before each test for deterministic isolation."""
    with pg_engine.begin() as conn:
        conn.execute(text(f"TRUNCATE TABLE {TABLES_TO_TRUNCATE} RESTART IDENTITY CASCADE"))
    yield


@pytest.fixture
def db(session_factory, clean_database) -> Generator[Session, None, None]:
    session = session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(session_factory, clean_database) -> Generator[TestClient, None, None]:
    """FastAPI TestClient giving each HTTP request its own independent DB session."""

    def _override_get_db() -> Generator[Session, None, None]:
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def auth_headers(user: User) -> dict[str, str]:
    token, _ = create_access_token(
        subject=str(user.id),
        role=user.role.value,
        club_id=user.club_id,
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def seeded_actors(db: Session) -> dict:
    """Create two clubs, their organizers, an admin, and two participants."""
    pw = hash_password("TestPass123!")
    bytecraft = Club(name="ByteCraft", slug="bytecraft", description="Dev club", color="#6366F1")
    nexus = Club(name="Nexus", slug="nexus", description="Security club", color="#10B981")
    db.add_all([bytecraft, nexus])
    db.flush()

    org_bc = User(
        full_name="ByteCraft Officer",
        email="org.bc@estin.dz",
        hashed_password=pw,
        role=UserRole.ORGANIZER,
        club_id=bytecraft.id,
    )
    org_nx = User(
        full_name="Nexus Officer",
        email="org.nx@estin.dz",
        hashed_password=pw,
        role=UserRole.ORGANIZER,
        club_id=nexus.id,
    )
    admin = User(
        full_name="ESTIN Admin",
        email="admin@estin.dz",
        hashed_password=pw,
        role=UserRole.ADMIN,
    )
    student_1 = User(
        full_name="Student One",
        email="student1@estin.dz",
        hashed_password=pw,
        role=UserRole.PARTICIPANT,
    )
    student_2 = User(
        full_name="Student Two",
        email="student2@estin.dz",
        hashed_password=pw,
        role=UserRole.PARTICIPANT,
    )
    db.add_all([org_bc, org_nx, admin, student_1, student_2])
    db.flush()

    future_start = datetime.now(UTC) + timedelta(days=5)
    event_bc = Event(
        club_id=bytecraft.id,
        title="ByteCraft Hackathon 2026",
        description="48h free student hackathon at ESTIN",
        event_type=EventType.HACKATHON,
        venue="ESTIN Main Amphitheater",
        starts_at=future_start,
        is_outdoor=False,
        created_by=org_bc.id,
    )
    event_nx = Event(
        club_id=nexus.id,
        title="Nexus CTF Night",
        description="Jeopardy-style CTF",
        event_type=EventType.CTF,
        venue="ESTIN Lab B",
        starts_at=future_start + timedelta(days=2),
        is_outdoor=False,
        created_by=org_nx.id,
    )
    db.add_all([event_bc, event_nx])
    db.flush()

    cat_bc_participant = TicketCategory(event_id=event_bc.id, name="Participant", quota=1)
    cat_bc_member = TicketCategory(event_id=event_bc.id, name="Member", quota=5)
    cat_nx_participant = TicketCategory(event_id=event_nx.id, name="Participant", quota=10)
    db.add_all([cat_bc_participant, cat_bc_member, cat_nx_participant])
    db.commit()

    return {
        "bytecraft": bytecraft,
        "nexus": nexus,
        "org_bc": org_bc,
        "org_nx": org_nx,
        "admin": admin,
        "student_1": student_1,
        "student_2": student_2,
        "event_bc": event_bc,
        "event_nx": event_nx,
        "cat_bc_participant": cat_bc_participant,
        "cat_bc_member": cat_bc_member,
        "cat_nx_participant": cat_nx_participant,
    }
