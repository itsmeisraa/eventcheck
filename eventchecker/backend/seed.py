"""Seed script – creates demo users, events, categories, and tickets for EventCheck."""

from sqlalchemy.orm import Session
from passlib.context import CryptContext
from datetime import datetime, timedelta, timezone

from app.core.database import Base, engine, get_db
from app.models import User, Event, TicketCategory, Ticket
from app.schemas.user import UserCreate
from app.services.auth import hash_password, create_access_token

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def init_db(db: Session) -> None:
    """Create all tables (idempotent – uses Base.metadata.create_all)."""
    Base.metadata.create_all(bind=engine)


def make_demo_users(db: Session) -> None:
    """Create organizer and participant demo users (if not exist)."""

    # Organizer
    org_email = "organizer@eventcheck.test"
    org = db.scalar(select(User).where(User.email == org_email))
    if not org:
        org = User(
            name="Organizer User",
            email=org_email,
            password_hash=hash_password("OrgPass123"),
            role="ORGANIZER",
        )
        db.add(org)
        db.commit()
        print(f"Created organizer: {org.email}")

    # Participant
    part_email = "participant@eventcheck.test"
    part = db.scalar(select(User).where(User.email == part_email))
    if not part:
        part = User(
            name="Participant User",
            email=part_email,
            password_hash=hash_password("PartPass123"),
            role="PARTICIPANT",
        )
        db.add(part)
        db.commit()
        print(f"Created participant: {part.email}")

    # A second participant for multi-user tests
    part2_email = "participant2@eventcheck.test"
    part2 = db.scalar(select(User).where(User.email == part2_email))
    if not part2:
        part2 = User(
            name="Participant Two",
            email=part2_email,
            password_hash=hash_password("PartPass123"),
            role="PARTICIPANT",
        )
        db.add(part2)
        db.commit()
        print(f"Created second participant: {part2.email}")


def make_demo_events_and_tickets(db: Session) -> None:
    """Create a sample event with categories and some reserved tickets."""
    users = db.scalars(select(User)).all()
    org = [u for u in users if u.role == "ORGANIZER"][0]
    part = [u for u in users if u.role == "PARTICIPANT"][0]

    # Create an outdoor event within the next 7 days
    from datetime import date
    event_date = datetime.now(timezone.utc) + timedelta(days=3)

    event = Event(
        title="Spring Club Meeting",
        description="Quarterly general meeting of the Coding Club",
        venue="Student Center Room 302",
        starts_at=event_date,
        is_outdoor=False,  # indoor for demo
        latitude=None,
        longitude=None,
        organizer_id=org.id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    # Create ticket categories
    categories = [
        TicketCategory(event_id=event.id, name="Standard", quota=50),
        TicketCategory(event_id=event.id, name="Student", quota=30),
        TicketCategory(event_id=event.id, name="Staff", quota=10),
    ]
    for cat in categories:
        db.add(cat)
    db.commit()

    # Reserve a few tickets for demonstration
    for _ in range(3):
        tick = Ticket(
            event_id=event.id,
            category_id=categories[0].id,  # Standard
            participant_id=part.id,
            status="VALID",
            token_id="",  # will be filled on actual reservation
        )
        db.add(tick)
    db.commit()

    # Reserve a couple more under different categories
    for i, cat in enumerate(categories[1:]):
        tick = Ticket(
            event_id=event.id,
            category_id=cat.id,
            participant_id=part.id if i == 0 else users[2].id if len(users) > 2 else part.id,
            status="VALID",
            token_id="",
        )
        db.add(tick)
    db.commit()

    print(f"Created event: {event.title} (id={event.id})")
    print(f"Categories: {[c.name for c in categories]}")
    print(f"Reserved 3 Standard tickets + some Student/Staff tickets")


def run_seed() -> None:
    """Entry point: initialize DB and add demo data."""
    init_db(db=None)  # create tables
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        init_db(db)  # ensure tables exist
        make_demo_users(db)
        make_demo_events_and_tickets(db)
    finally:
        db.close()
        print("\nSeed data ready.")


if __name__ == "__main__":
    run_seed()