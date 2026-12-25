"""Idempotent seed script populating EventCheck with realistic ESTIN data.

Creates (or updates in place) the six ESTIN clubs, the 13 demo accounts
(1 admin, 6 club organizers, 6 participants - all with DEMO_PASSWORD),
6 events with ticket categories, and realistic tickets (some VALID,
some USED) so dashboards and the door scanner work immediately.

Idempotent means per-row upserts by natural key (club slug, user email,
event club+title, category event+name, ticket participant+event):
re-running repairs partial/older seeds instead of skipping. In
particular it adds clubs/accounts added in later versions and resets a
demo account's password when it no longer matches DEMO_PASSWORD (e.g.
databases seeded before the password was renamed).

If the target database has no tables yet, migrations are applied first
(``alembic upgrade head``), so a fresh database works with just this
script - no separate step to remember.

Usage:
    cd backend
    python seed.py

Requires the project dependencies (see requirements-dev.txt), ideally
inside the virtual environment: ``.venv\\Scripts\\activate`` on Windows.
The database is taken from DATABASE_URL / backend/.env (see
app/core/config.py), independent of the current working directory.
"""

import secrets
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

try:
    from sqlalchemy import func, inspect, select

    from app.core.config import get_settings
    from app.core.database import Base, SessionLocal, engine
    from app.core.security import hash_password, verify_password
    from app.models import (  # noqa: E402
        Club,
        Event,
        EventType,
        Ticket,
        TicketCategory,
        TicketStatus,
        User,
        UserRole,
    )
except ImportError as exc:
    print(f"Seed aborted: missing dependency ({exc}).", file=sys.stderr)
    print("Activate the virtual environment and install the backend deps first:", file=sys.stderr)
    print(r"  Windows:        .venv\Scripts\activate", file=sys.stderr)
    print("  Linux/macOS:    source .venv/bin/activate", file=sys.stderr)
    print("  Then:           pip install -r requirements-dev.txt", file=sys.stderr)
    raise SystemExit(2) from exc

DEMO_PASSWORD = "EventCheck2026!"

CLUBS_DATA = [
    (
        "ByteCraft",
        "bytecraft",
        "First scientific club at ESTIN Bejaia, bringing together students passionate about "
        "technology, science, and innovation.",
        "#6366F1",
    ),
    (
        "Nexus",
        "nexus",
        "The cybersecurity club at ESTIN Bejaia, dedicated to cybersecurity, digital "
        "protection, and technology.",
        "#10B981",
    ),
    (
        "SOAI",
        "soai",
        "School of AI Bejaia - a student club at ESTIN for Artificial Intelligence and "
        "Data Science.",
        "#F59E0B",
    ),
    (
        "LDC",
        "ldc",
        "Leisure & Discovery Club - making university life more than just studying through "
        "new experiences and shared memories.",
        "#EC4899",
    ),
    (
        "ORIGO",
        "origo",
        "Community-driven club at ESTIN Bejaia dedicated to environmental sustainability "
        "and social impact.",
        "#0EA5E9",
    ),
    (
        "RASA",
        "rasa",
        "Cultural and artistic club at ESTIN Bejaia - creativity, self-expression, and "
        "human connection through music, art, chess, literature, and charity.",
        "#E0702F",
    ),
]

ORGANIZER_SPECS = [
    ("ByteCraft", "Yanis Boudiaf", "bytecraft.officer@estin.dz"),
    ("Nexus", "Meriem Khelifi", "nexus.officer@estin.dz"),
    ("SOAI", "Riadh Mansouri", "soai.officer@estin.dz"),
    ("LDC", "Lina Benali", "ldc.officer@estin.dz"),
    ("ORIGO", "Sami Ait-Ali", "origo.officer@estin.dz"),
    ("RASA", "Nadia Cherif", "rasa.officer@estin.dz"),
]

STUDENT_SPECS = [
    ("Amine Ziani", "student@estin.dz"),
    ("Sarah Toumi", "sarah.toumi@estin.dz"),
    ("Walid Haddad", "walid.haddad@estin.dz"),
    ("Ines Meziane", "ines.meziane@estin.dz"),
    ("Karim Brahimi", "karim.brahimi@estin.dz"),
    ("Nour Belkacem", "nour.belkacem@estin.dz"),
]

EVENT_SPECS = [
    {
        "club": "ByteCraft",
        "title": "ByteCraft Winter Hackathon 2026",
        "description": "48-hour free student hackathon building campus solutions at "
        "ESTIN Amizour.",
        "event_type": EventType.HACKATHON,
        "venue": "ESTIN Main Amphitheater",
        "starts_in_days": 4,
        "is_outdoor": False,
        "lat": None,
        "lon": None,
        "categories": [("Participant", 80), ("Member", 20), ("Staff", 10)],
    },
    {
        "club": "Nexus",
        "title": "Nexus CyberCTF Finals",
        "description": "Jeopardy & Attack-Defense CTF hosted on the ESTIN security lab " "cluster.",
        "event_type": EventType.CTF,
        "venue": "ESTIN Cybersecurity Lab B2",
        "starts_in_days": 6,
        "is_outdoor": False,
        "lat": None,
        "lon": None,
        "categories": [("Participant", 60), ("Member", 15)],
    },
    {
        "club": "SOAI",
        "title": "SOAI Béjaïa AI Datathon",
        "description": "Applied machine learning challenge on Algerian healthcare & "
        "energy datasets.",
        "event_type": EventType.DATATHON,
        "venue": "ESTIN Innovation Hub",
        "starts_in_days": 11,
        "is_outdoor": False,
        "lat": None,
        "lon": None,
        "categories": [("Participant", 70), ("Mentor", 10)],
    },
    {
        "club": "LDC",
        "title": "LDC Cap Carbon Cultural Trip",
        "description": "Free guided student trip to Cap Carbon & Pic des Singes in Béjaïa.",
        "event_type": EventType.TRIP,
        "venue": "Cap Carbon, Béjaïa",
        "starts_in_days": 3,
        "is_outdoor": True,
        "lat": 36.7745,
        "lon": 5.1036,
        "categories": [("Participant", 45), ("Staff", 5)],
    },
    {
        "club": "ORIGO",
        "title": "ORIGO Tikjda Mountain Hike",
        "description": "Full-day outdoor hike in Djurdjura National Park " "(weather-monitored).",
        "event_type": EventType.HIKE,
        "venue": "Tikjda Trailhead, Djurdjura",
        "starts_in_days": 5,
        "is_outdoor": True,
        "lat": 36.4478,
        "lon": 4.1292,
        "categories": [("Participant", 35), ("Guide", 5)],
    },
    {
        "club": "RASA",
        "title": "RASA Speaking Club & Cultural Night",
        "description": "Free sociocultural evening with English/French speaking club, "
        "literature, art, music, and chess corners at ESTIN.",
        "event_type": EventType.OTHER,
        "venue": "ESTIN Library Club Room",
        "starts_in_days": 7,
        "is_outdoor": False,
        "lat": None,
        "lon": None,
        "categories": [("Participant", 60), ("Member", 15), ("Staff", 5)],
    },
]


def _ensure_schema() -> None:
    """Apply migrations when the database is still empty (fresh database)."""
    if inspect(engine).has_table("clubs"):
        return
    print("Database tables missing - running migrations (alembic upgrade head)...")
    try:
        from alembic.config import Config

        from alembic import command

        cfg = Config(str(BACKEND_DIR / "alembic.ini"))
        cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
        cfg.set_main_option("sqlalchemy.url", get_settings().database_url.replace("%", "%%"))
        command.upgrade(cfg, "head")
    except Exception as exc:
        print(f"Migrations failed ({exc}); creating tables from the ORM models instead...")
        Base.metadata.create_all(engine)
        try:
            from alembic.config import Config

            from alembic import command

            cfg = Config(str(BACKEND_DIR / "alembic.ini"))
            cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
            cfg.set_main_option("sqlalchemy.url", get_settings().database_url.replace("%", "%%"))
            command.stamp(cfg, "head")
        except Exception:
            pass  # Tables exist; seed data below is what matters.


def _password_needs_reset(user: User) -> bool:
    """True when the stored hash does not match the documented demo password."""
    try:
        return not verify_password(DEMO_PASSWORD, user.hashed_password)
    except Exception:
        return True


def seed() -> None:
    db = SessionLocal()
    try:
        _ensure_schema()
        pw_hash = hash_password(DEMO_PASSWORD)
        now = datetime.now(UTC)

        # 1. The 6 ESTIN clubs, upserted by slug.
        clubs: dict[str, Club] = {}
        for name, slug, desc, color in CLUBS_DATA:
            club = db.execute(select(Club).where(Club.slug == slug)).scalar_one_or_none()
            if club is None:
                club = db.execute(select(Club).where(Club.name == name)).scalar_one_or_none()
            if club is None:
                club = Club(name=name, slug=slug, description=desc, color=color)
                db.add(club)
            else:
                club.name, club.slug, club.description, club.color = name, slug, desc, color
            clubs[name] = club
        db.flush()

        # 2. Admin, 6 club organizers, and 6 students, upserted by email.
        #    Existing accounts get their role/club refreshed and their
        #    password reset to DEMO_PASSWORD when it no longer matches -
        #    this is what repairs databases seeded by older versions.
        def upsert_user(
            full_name: str, email: str, role: UserRole, club_id: int | None = None
        ) -> User:
            user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
            if user is None:
                user = User(
                    full_name=full_name,
                    email=email,
                    hashed_password=pw_hash,
                    role=role,
                    club_id=club_id,
                )
                db.add(user)
            else:
                user.full_name, user.role, user.club_id = full_name, role, club_id
                if _password_needs_reset(user):
                    user.hashed_password = pw_hash
            return user

        upsert_user("ESTIN Administration", "admin@estin.dz", UserRole.ADMIN)

        organizers: dict[str, User] = {}
        for club_name, full_name, email in ORGANIZER_SPECS:
            organizers[club_name] = upsert_user(
                full_name, email, UserRole.ORGANIZER, club_id=clubs[club_name].id
            )
        db.flush()

        students = [
            upsert_user(full_name, email, UserRole.PARTICIPANT)
            for full_name, email in STUDENT_SPECS
        ]
        db.flush()

        # 3. Events across all 6 clubs, upserted by (club, title), with
        #    their ticket categories upserted by (event, name). Dates are
        #    refreshed to now + offset so the demo events stay upcoming.
        created_events: list[tuple[Event, list[TicketCategory], User]] = []
        all_categories: list[TicketCategory] = []
        for spec in EVENT_SPECS:
            club = clubs[spec["club"]]
            org = organizers[spec["club"]]
            days = spec["starts_in_days"]
            starts_at = now + timedelta(days=days)
            ev = db.execute(
                select(Event).where(Event.club_id == club.id, Event.title == spec["title"])
            ).scalar_one_or_none()
            if ev is None:
                ev = Event(club_id=club.id, title=spec["title"])
                db.add(ev)
            ev.description = spec["description"]
            ev.event_type = spec["event_type"]
            ev.venue = spec["venue"]
            ev.starts_at = starts_at
            ev.ends_at = starts_at + timedelta(hours=6)
            ev.is_outdoor = spec["is_outdoor"]
            ev.latitude = spec["lat"]
            ev.longitude = spec["lon"]
            ev.created_by = org.id
            db.flush()

            cats: list[TicketCategory] = []
            for cat_name, quota in spec["categories"]:
                cat = db.execute(
                    select(TicketCategory).where(
                        TicketCategory.event_id == ev.id, TicketCategory.name == cat_name
                    )
                ).scalar_one_or_none()
                if cat is None:
                    cat = TicketCategory(event_id=ev.id, name=cat_name, quota=quota)
                    db.add(cat)
                else:
                    cat.quota = quota
                cats.append(cat)
                all_categories.append(cat)
            db.flush()
            created_events.append((ev, cats, org))

        # 4. Realistic ticket reservations + check-ins (USED and VALID),
        #    upserted by (participant, event); existing QR token_ids kept.
        for ev_idx, (ev, cats, org) in enumerate(created_events):
            participant_cat = cats[0]
            for stu_idx, stu in enumerate(students):
                if ev_idx == len(created_events) - 1 and stu_idx >= 4:
                    continue  # Last event (RASA) gets the first 4 students only.
                is_used = (stu_idx + ev_idx) % 2 == 0
                used_at = (now - timedelta(hours=2)) if is_used else None
                scanned_by = org.id if is_used else None
                ticket = db.execute(
                    select(Ticket).where(Ticket.participant_id == stu.id, Ticket.event_id == ev.id)
                ).scalar_one_or_none()
                if ticket is None:
                    ticket = Ticket(
                        event_id=ev.id,
                        category_id=participant_cat.id,
                        participant_id=stu.id,
                        token_id=secrets.token_urlsafe(24),
                        status=TicketStatus.USED if is_used else TicketStatus.VALID,
                        used_at=used_at,
                        scanned_by=scanned_by,
                    )
                    db.add(ticket)
                else:
                    ticket.category_id = participant_cat.id
                    ticket.status = TicketStatus.USED if is_used else TicketStatus.VALID
                    ticket.used_at = used_at
                    ticket.scanned_by = scanned_by
        db.flush()

        # 5. reserved_count must equal the real ticket count per category
        #    (and never exceed quota) - recompute instead of incrementing,
        #    so re-runs cannot drift.
        counts = dict(
            db.execute(
                select(Ticket.category_id, func.count(Ticket.id)).group_by(Ticket.category_id)
            ).all()
        )
        for cat in all_categories:
            count = counts.get(cat.id, 0)
            cat.reserved_count = count
            if cat.quota < count:
                cat.quota = count

        db.commit()

        n_clubs = db.execute(select(func.count()).select_from(Club)).scalar_one()
        n_users = db.execute(select(func.count()).select_from(User)).scalar_one()
        n_events = db.execute(select(func.count()).select_from(Event)).scalar_one()
        n_tickets = db.execute(select(func.count()).select_from(Ticket)).scalar_one()
        n_used = db.execute(
            select(func.count()).select_from(Ticket).where(Ticket.status == TicketStatus.USED)
        ).scalar_one()
        n_valid = n_tickets - n_used
        print(
            f"Seed complete (idempotent): {n_clubs} clubs, {n_users} users, "
            f"{n_events} events, {n_tickets} tickets ({n_valid} VALID, {n_used} USED)."
        )
        print(f"Demo password for all {n_users} demo accounts: {DEMO_PASSWORD}")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
