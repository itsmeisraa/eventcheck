"""Real PostgreSQL integration tests for the participation dashboard and its RBAC."""

import secrets
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.models import Event, Ticket, TicketCategory, TicketStatus, User
from tests.conftest import auth_headers


def _reserve(
    db: Session,
    event: Event,
    category: TicketCategory,
    student: User,
    *,
    used: bool = False,
    scanner: User | None = None,
) -> None:
    category.reserved_count += 1
    db.add(
        Ticket(
            event_id=event.id,
            category_id=category.id,
            participant_id=student.id,
            token_id=secrets.token_urlsafe(16),
            status=TicketStatus.USED if used else TicketStatus.VALID,
            used_at=datetime.now(UTC) if used else None,
            scanned_by=scanner.id if used and scanner is not None else None,
        )
    )
    db.commit()


def test_admin_dashboard_counts_every_club(client, db, seeded_actors) -> None:
    a = seeded_actors
    _reserve(
        db, a["event_bc"], a["cat_bc_participant"], a["student_1"], used=True, scanner=a["org_bc"]
    )
    _reserve(db, a["event_bc"], a["cat_bc_member"], a["student_2"])
    _reserve(db, a["event_nx"], a["cat_nx_participant"], a["student_1"])

    res = client.get("/dashboard/admin", headers=auth_headers(a["admin"]))
    assert res.status_code == 200
    body = res.json()

    assert body["scope"] == "all"
    assert body["totals"] == {
        "events": 2,
        "participants": 2,
        "reservations": 3,
        "checkins": 1,
    }
    assert [row["club_name"] for row in body["clubs"]] == ["ByteCraft", "Nexus"]
    assert body["clubs"][0]["events"] == 1
    assert body["clubs"][0]["participants"] == 2
    assert body["clubs"][0]["reservations"] == 2
    assert body["clubs"][0]["checkins"] == 1
    assert body["clubs"][1]["participants"] == 1
    assert body["clubs"][1]["checkins"] == 0


def test_admin_dashboard_includes_clubs_without_events(client, db, seeded_actors) -> None:
    from app.models import Club

    db.add(Club(name="Empty Club", slug="empty", color="#123456"))
    db.commit()

    body = client.get("/dashboard/admin", headers=auth_headers(seeded_actors["admin"])).json()
    empty = next(row for row in body["clubs"] if row["club_name"] == "Empty Club")
    assert empty["events"] == 0
    assert empty["participants"] == 0
    assert empty["reservations"] == 0
    assert empty["checkins"] == 0


def test_club_dashboard_scoped_to_own_club(client, db, seeded_actors) -> None:
    a = seeded_actors
    _reserve(
        db, a["event_bc"], a["cat_bc_participant"], a["student_1"], used=True, scanner=a["org_bc"]
    )
    _reserve(db, a["event_bc"], a["cat_bc_member"], a["student_2"])
    _reserve(db, a["event_nx"], a["cat_nx_participant"], a["student_1"])

    res = client.get("/dashboard/club", headers=auth_headers(a["org_bc"]))
    assert res.status_code == 200
    body = res.json()
    assert body["scope"] == "club"
    assert body["club_name"] == "ByteCraft"
    assert body["totals"] == {
        "events": 1,
        "participants": 2,
        "reservations": 2,
        "checkins": 1,
    }
    assert len(body["events"]) == 1
    assert body["events"][0]["remaining_quota"] == 4
    assert body["events"][0]["checkins"] == 1

    nexus = client.get("/dashboard/club", headers=auth_headers(a["org_nx"])).json()
    assert nexus["totals"]["participants"] == 1
    assert nexus["totals"]["reservations"] == 1
    assert nexus["totals"]["checkins"] == 0


def test_event_dashboard_categories_and_permissions(client, db, seeded_actors) -> None:
    a = seeded_actors
    _reserve(
        db, a["event_bc"], a["cat_bc_participant"], a["student_1"], used=True, scanner=a["org_bc"]
    )
    _reserve(db, a["event_bc"], a["cat_bc_member"], a["student_2"])

    res = client.get(f"/dashboard/events/{a['event_bc'].id}", headers=auth_headers(a["org_bc"]))
    assert res.status_code == 200
    body = res.json()
    assert body["title"] == a["event_bc"].title
    assert body["totals"]["participants"] == 2
    assert body["totals"]["reservations"] == 2
    assert body["totals"]["checkins"] == 1
    assert [row["remaining"] for row in body["categories"]] == [0, 4]

    admin = client.get(f"/dashboard/events/{a['event_bc'].id}", headers=auth_headers(a["admin"]))
    assert admin.status_code == 200
    assert (
        client.get(
            f"/dashboard/events/{a['event_bc'].id}", headers=auth_headers(a["org_nx"])
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/dashboard/events/{a['event_bc'].id}", headers=auth_headers(a["student_1"])
        ).status_code
        == 403
    )
    assert (
        client.get("/dashboard/events/99999", headers=auth_headers(a["admin"])).status_code == 404
    )


def test_dashboard_role_matrix(client, seeded_actors) -> None:
    a = seeded_actors
    assert client.get("/dashboard/admin", headers=auth_headers(a["org_bc"])).status_code == 403
    assert client.get("/dashboard/admin", headers=auth_headers(a["student_1"])).status_code == 403
    assert client.get("/dashboard/club", headers=auth_headers(a["admin"])).status_code == 403
    assert client.get("/dashboard/club", headers=auth_headers(a["student_1"])).status_code == 403
