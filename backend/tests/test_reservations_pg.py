"""Real PostgreSQL integration & concurrency tests for events, categories, and reservations."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import Ticket, TicketCategory, TicketStatus, User, UserRole
from tests.conftest import auth_headers


def test_reserve_ticket_success(client: TestClient, db: Session, seeded_actors: dict) -> None:
    event = seeded_actors["event_bc"]
    cat = seeded_actors["cat_bc_participant"]
    student = seeded_actors["student_1"]

    res = client.post(
        f"/events/{event.id}/reservations",
        json={"category_id": cat.id},
        headers=auth_headers(student),
    )
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["status"] == TicketStatus.VALID.value
    assert body["event_id"] == event.id
    assert body["category_id"] == cat.id
    assert body["participant_id"] == student.id
    assert body["token_id"]

    db.expire_all()
    refreshed_cat = db.get(TicketCategory, cat.id)
    assert refreshed_cat is not None and refreshed_cat.reserved_count == 1

    tickets_res = client.get("/me/tickets", headers=auth_headers(student))
    assert tickets_res.status_code == 200
    assert len(tickets_res.json()) == 1
    assert tickets_res.json()[0]["id"] == body["id"]

    detail_res = client.get(f"/events/{event.id}")
    assert detail_res.status_code == 200
    cat_payload = next(c for c in detail_res.json()["categories"] if c["id"] == cat.id)
    assert cat_payload["reserved_count"] == 1
    assert cat_payload["remaining"] == 0


def test_reserve_duplicate_returns_409(
    client: TestClient, db: Session, seeded_actors: dict
) -> None:
    event = seeded_actors["event_bc"]
    cat_1 = seeded_actors["cat_bc_participant"]
    cat_2 = seeded_actors["cat_bc_member"]
    student = seeded_actors["student_1"]
    headers = auth_headers(student)

    first = client.post(
        f"/events/{event.id}/reservations", json={"category_id": cat_1.id}, headers=headers
    )
    assert first.status_code == 201

    # Even targeting another category of the same event must be rejected (one ticket per event).
    second = client.post(
        f"/events/{event.id}/reservations", json={"category_id": cat_2.id}, headers=headers
    )
    assert second.status_code == 409

    db.expire_all()
    assert db.get(TicketCategory, cat_2.id).reserved_count == 0
    total = db.execute(select(func.count(Ticket.id)).where(Ticket.event_id == event.id)).scalar()
    assert total == 1


def test_reserve_quota_full_returns_409(
    client: TestClient, db: Session, seeded_actors: dict
) -> None:
    event = seeded_actors["event_bc"]
    cat = seeded_actors["cat_bc_participant"]  # quota = 1

    r1 = client.post(
        f"/events/{event.id}/reservations",
        json={"category_id": cat.id},
        headers=auth_headers(seeded_actors["student_1"]),
    )
    assert r1.status_code == 201

    r2 = client.post(
        f"/events/{event.id}/reservations",
        json={"category_id": cat.id},
        headers=auth_headers(seeded_actors["student_2"]),
    )
    assert r2.status_code == 409

    db.expire_all()
    assert db.get(TicketCategory, cat.id).reserved_count == 1


def test_reserve_wrong_event_category_returns_404(
    client: TestClient, seeded_actors: dict
) -> None:
    res = client.post(
        f"/events/{seeded_actors['event_bc'].id}/reservations",
        json={"category_id": seeded_actors["cat_nx_participant"].id},
        headers=auth_headers(seeded_actors["student_1"]),
    )
    assert res.status_code == 404


def test_reserve_requires_auth_and_participant_role(
    client: TestClient, seeded_actors: dict
) -> None:
    event = seeded_actors["event_bc"]
    cat = seeded_actors["cat_bc_member"]

    assert (
        client.post(f"/events/{event.id}/reservations", json={"category_id": cat.id}).status_code
        == 401
    )
    assert (
        client.post(
            f"/events/{event.id}/reservations",
            json={"category_id": cat.id},
            headers=auth_headers(seeded_actors["admin"]),
        ).status_code
        == 403
    )


def test_organizer_ownership_validation_and_admin_readonly(
    client: TestClient, seeded_actors: dict
) -> None:
    future = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()
    past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()

    # Own club event creation succeeds (201)
    created = client.post(
        "/events",
        json={
            "title": "ByteCraft Datathon",
            "event_type": "DATATHON",
            "venue": "ESTIN Hall",
            "starts_at": future,
            "is_outdoor": False,
        },
        headers=auth_headers(seeded_actors["org_bc"]),
    )
    assert created.status_code == 201
    new_event_id = created.json()["id"]

    # Past starts_at rejected (422)
    assert (
        client.post(
            "/events",
            json={"title": "Past Event", "venue": "Hall", "starts_at": past},
            headers=auth_headers(seeded_actors["org_bc"]),
        ).status_code
        == 422
    )

    # Organizer cannot create event for another club (403)
    assert (
        client.post(
            "/events",
            json={
                "title": "Sneaky Event",
                "venue": "Hall",
                "starts_at": future,
                "club_id": seeded_actors["nexus"].id,
            },
            headers=auth_headers(seeded_actors["org_bc"]),
        ).status_code
        == 403
    )

    # Admin and Participant are blocked from creating events (403)
    for actor_key in ("admin", "student_1"):
        assert (
            client.post(
                "/events",
                json={"title": "Blocked Event", "venue": "Hall", "starts_at": future},
                headers=auth_headers(seeded_actors[actor_key]),
            ).status_code
            == 403
        )

    # Organizer cannot add category to another club's event (403)
    assert (
        client.post(
            f"/events/{new_event_id}/categories",
            json={"name": "VIP", "quota": 10},
            headers=auth_headers(seeded_actors["org_nx"]),
        ).status_code
        == 403
    )

    # Negative quota rejected (422)
    assert (
        client.post(
            f"/events/{new_event_id}/categories",
            json={"name": "Bad", "quota": -5},
            headers=auth_headers(seeded_actors["org_bc"]),
        ).status_code
        == 422
    )


def test_quota_change_100_to_120_and_below_reserved_blocked(
    client: TestClient, seeded_actors: dict
) -> None:
    event = seeded_actors["event_bc"]
    headers = auth_headers(seeded_actors["org_bc"])

    cat_res = client.post(
        f"/events/{event.id}/categories",
        json={"name": "General", "quota": 100},
        headers=headers,
    )
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["id"]

    # Reserve 1 seat first
    r_res = client.post(
        f"/events/{event.id}/reservations",
        json={"category_id": cat_id},
        headers=auth_headers(seeded_actors["student_1"]),
    )
    assert r_res.status_code == 201

    # Raise quota from 100 -> 120 succeeds
    up = client.patch(
        f"/events/{event.id}/categories/{cat_id}",
        json={"quota": 120},
        headers=headers,
    )
    assert up.status_code == 200
    assert up.json()["quota"] == 120
    assert up.json()["remaining"] == 119

    # Lowering quota below reserved_count (0 < 1) returns 409
    down = client.patch(
        f"/events/{event.id}/categories/{cat_id}",
        json={"quota": 0},
        headers=headers,
    )
    assert down.status_code == 409


def test_concurrent_last_seat_reservation(
    client: TestClient, db: Session, seeded_actors: dict
) -> None:
    """10 simultaneous requests race for the last seat: exactly 1 gets 201, 9 get 409, zero 500s."""
    event = seeded_actors["event_bc"]
    cat = seeded_actors["cat_bc_participant"]  # quota = 1

    pw = hash_password("RacePass123!")
    participants = [
        User(
            full_name=f"Racer {i}",
            email=f"racer{i}@estin.dz",
            hashed_password=pw,
            role=UserRole.PARTICIPANT,
        )
        for i in range(10)
    ]
    db.add_all(participants)
    db.commit()
    header_list = [auth_headers(u) for u in participants]

    barrier = Barrier(10)

    def _attempt(hdrs: dict[str, str]) -> int:
        barrier.wait()
        resp = client.post(
            f"/events/{event.id}/reservations",
            json={"category_id": cat.id},
            headers=hdrs,
        )
        return resp.status_code

    with ThreadPoolExecutor(max_workers=10) as pool:
        statuses = list(pool.map(_attempt, header_list))

    assert statuses.count(201) == 1, f"Expected exactly 1 success, got: {statuses}"
    assert statuses.count(409) == 9, f"Expected exactly 9 conflicts, got: {statuses}"
    assert 500 not in statuses

    db.expire_all()
    refreshed_cat = db.get(TicketCategory, cat.id)
    ticket_count = db.execute(
        select(func.count(Ticket.id)).where(Ticket.category_id == cat.id)
    ).scalar_one()
    assert refreshed_cat.reserved_count == 1
    assert ticket_count == 1
