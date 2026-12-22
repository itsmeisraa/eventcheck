"""Idempotent seed script populating EventCheck with realistic ESTIN data.

Creates clubs, users, events, tickets, and check-ins.

Usage:
    cd backend
    python seed.py
"""

import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import (
    Club,
    Event,
    EventType,
    Ticket,
    TicketCategory,
    TicketStatus,
    User,
    UserRole,
)

DEMO_PASSWORD = "EventCheck2026!"


def seed() -> None:
    db = SessionLocal()
    try:
        if db.execute(select(Club.id)).first() is not None:
            print("Database already seeded — skipping.")
            return

        pw_hash = hash_password(DEMO_PASSWORD)
        now = datetime.now(UTC)

        # 1. All 6 ESTIN clubs with fixed brand colors
        clubs_data = [
            (
                "ByteCraft",
                "bytecraft",
                "Software engineering, web, and hackathons at ESTIN",
                "#6366F1",
            ),
            ("Nexus", "nexus", "Cybersecurity, CTFs, and network defense club", "#10B981"),
            ("SOAI", "soai", "School of AI Béjaïa — ML, data science, and datathons", "#F59E0B"),
            (
                "LDC",
                "ldc",
                "Leisure & Discoveries Club (Loisirs & Découvertes) — cultural outings, "
                "well-being, and student growth",
                "#EC4899",
            ),
            (
                "ORIGO",
                "origo",
                "Ecology, volunteering, reforestation, and outdoor adventures at ESTIN",
                "#0EA5E9",
            ),
            (
                "RASA",
                "rasa",
                "Sociocultural club — art, music, literature, chess, and student well-being",
                "#E0702F",
            ),
        ]
        clubs: dict[str, Club] = {}
        for name, slug, desc, color in clubs_data:
            club = Club(name=name, slug=slug, description=desc, color=color)
            db.add(club)
            clubs[name] = club
        db.flush()

        # 2. Admin, 6 club organizers, and 6 students
        admin = User(
            full_name="ESTIN Administration",
            email="admin@estin.dz",
            hashed_password=pw_hash,
            role=UserRole.ADMIN,
        )
        db.add(admin)

        organizers: dict[str, User] = {}
        org_specs = [
            ("ByteCraft", "Yanis Boudiaf", "bytecraft.officer@estin.dz"),
            ("Nexus", "Meriem Khelifi", "nexus.officer@estin.dz"),
            ("SOAI", "Riadh Mansouri", "soai.officer@estin.dz"),
            ("LDC", "Lina Benali", "ldc.officer@estin.dz"),
            ("ORIGO", "Sami Ait-Ali", "origo.officer@estin.dz"),
            ("RASA", "Nadia Cherif", "rasa.officer@estin.dz"),
        ]
        for club_name, full_name, email in org_specs:
            org = User(
                full_name=full_name,
                email=email,
                hashed_password=pw_hash,
                role=UserRole.ORGANIZER,
                club_id=clubs[club_name].id,
            )
            db.add(org)
            organizers[club_name] = org

        students: list[User] = []
        student_specs = [
            ("Amine Ziani", "student@estin.dz"),
            ("Sarah Toumi", "sarah.toumi@estin.dz"),
            ("Walid Haddad", "walid.haddad@estin.dz"),
            ("Ines Meziane", "ines.meziane@estin.dz"),
            ("Karim Brahimi", "karim.brahimi@estin.dz"),
            ("Nour Belkacem", "nour.belkacem@estin.dz"),
        ]
        for full_name, email in student_specs:
            stu = User(
                full_name=full_name,
                email=email,
                hashed_password=pw_hash,
                role=UserRole.PARTICIPANT,
            )
            db.add(stu)
            students.append(stu)
        db.flush()

        # 3. Events across all 6 clubs and all event types
        event_specs = [
            {
                "club": "ByteCraft",
                "title": "ByteCraft Winter Hackathon 2026",
                "description": "48-hour free student hackathon building campus solutions at "
                "ESTIN Amizour.",
                "event_type": EventType.HACKATHON,
                "venue": "ESTIN Main Amphitheater",
                "starts_at": now + timedelta(days=4),
                "is_outdoor": False,
                "lat": None,
                "lon": None,
                "categories": [("Participant", 80), ("Member", 20), ("Staff", 10)],
            },
            {
                "club": "Nexus",
                "title": "Nexus CyberCTF Finals",
                "description": "Jeopardy & Attack-Defense CTF hosted on the ESTIN security lab "
                "cluster.",
                "event_type": EventType.CTF,
                "venue": "ESTIN Cybersecurity Lab B2",
                "starts_at": now + timedelta(days=6),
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
                "starts_at": now + timedelta(days=11),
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
                "starts_at": now + timedelta(days=3),
                "is_outdoor": True,
                "lat": 36.7745,
                "lon": 5.1036,
                "categories": [("Participant", 45), ("Staff", 5)],
            },
            {
                "club": "ORIGO",
                "title": "ORIGO Tikjda Mountain Hike",
                "description": "Full-day outdoor hike in Djurdjura National Park "
                "(weather-monitored).",
                "event_type": EventType.HIKE,
                "venue": "Tikjda Trailhead, Djurdjura",
                "starts_at": now + timedelta(days=5),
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
                "starts_at": now + timedelta(days=7),
                "is_outdoor": False,
                "lat": None,
                "lon": None,
                "categories": [("Participant", 60), ("Member", 15), ("Staff", 5)],
            },
        ]

        created_events: list[tuple[Event, list[TicketCategory], User]] = []
        for spec in event_specs:
            club = clubs[spec["club"]]
            org = organizers[spec["club"]]
            ev = Event(
                club_id=club.id,
                title=spec["title"],
                description=spec["description"],
                event_type=spec["event_type"],
                venue=spec["venue"],
                starts_at=spec["starts_at"],
                ends_at=spec["starts_at"] + timedelta(hours=6),
                is_outdoor=spec["is_outdoor"],
                latitude=spec["lat"],
                longitude=spec["lon"],
                created_by=org.id,
            )
            db.add(ev)
            db.flush()

            cats: list[TicketCategory] = []
            for cat_name, quota in spec["categories"]:
                c = TicketCategory(event_id=ev.id, name=cat_name, quota=quota, reserved_count=0)
                db.add(c)
                cats.append(c)

            db.flush()
            created_events.append((ev, cats, org))

        # 4. Realistic ticket reservations + check-ins (USED and VALID)
        for ev_idx, (ev, cats, org) in enumerate(created_events):
            participant_cat = cats[0]
            for stu_idx, stu in enumerate(students):
                if ev_idx == 5 and stu_idx >= 4:
                    continue
                is_used = (stu_idx + ev_idx) % 2 == 0
                ticket = Ticket(
                    event_id=ev.id,
                    category_id=participant_cat.id,
                    participant_id=stu.id,
                    token_id=secrets.token_urlsafe(24),
                    status=TicketStatus.USED if is_used else TicketStatus.VALID,
                    used_at=(now - timedelta(hours=2)) if is_used else None,
                    scanned_by=org.id if is_used else None,
                )
                db.add(ticket)
                participant_cat.reserved_count += 1

        db.commit()
        print("Seeded 6 ESTIN clubs, 13 users, 6 events, tickets, and check-ins.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
