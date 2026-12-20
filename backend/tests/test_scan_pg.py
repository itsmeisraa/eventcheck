"""Real PostgreSQL integration & concurrency tests for QR ticket retrieval and scanning."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from threading import Barrier

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import Ticket, TicketStatus
from app.services import qr_service
from tests.conftest import auth_headers


def _reserve_ticket(client: TestClient, event_id: int, category_id: int, student) -> dict:
    res = client.post(
        f"/events/{event_id}/reservations",
        json={"category_id": category_id},
        headers=auth_headers(student),
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_get_ticket_authorization_and_no_secret_leak(
    client: TestClient, seeded_actors: dict
) -> None:
    ticket = _reserve_ticket(
        client,
        seeded_actors["event_bc"].id,
        seeded_actors["cat_bc_participant"].id,
        seeded_actors["student_1"],
    )
    tid = ticket["id"]
    secret = get_settings().qr_hmac_secret

    # Owner can view
    owner_res = client.get(f"/tickets/{tid}", headers=auth_headers(seeded_actors["student_1"]))
    assert owner_res.status_code == 200
    assert owner_res.json()["qr_token"]
    assert secret not in owner_res.text

    # Same-club organizer can view
    org_res = client.get(f"/tickets/{tid}", headers=auth_headers(seeded_actors["org_bc"]))
    assert org_res.status_code == 200
    assert org_res.json()["qr_token"] == owner_res.json()["qr_token"]

    # Other student, other-club organizer, and admin are forbidden (403)
    for forbidden_actor in ("student_2", "org_nx", "admin"):
        res = client.get(f"/tickets/{tid}", headers=auth_headers(seeded_actors[forbidden_actor]))
        assert res.status_code == 403

    # Unauthenticated returns 401
    assert client.get(f"/tickets/{tid}").status_code == 401


def test_first_scan_ok_and_second_scan_409_original_used_at(
    client: TestClient, db: Session, seeded_actors: dict
) -> None:
    ticket = _reserve_ticket(
        client,
        seeded_actors["event_bc"].id,
        seeded_actors["cat_bc_participant"].id,
        seeded_actors["student_1"],
    )
    qr_token = ticket["qr_token"]
    headers = auth_headers(seeded_actors["org_bc"])

    first = client.post("/scan/validate", json={"token": qr_token}, headers=headers)
    assert first.status_code == 200, first.text
    first_body = first.json()
    assert first_body["code"] == "ACCEPTED"
    assert first_body["status"] == TicketStatus.USED.value
    original_used_at = first_body["used_at"]
    assert original_used_at

    # Second scan must return 409 ALREADY_USED with the exact original server used_at
    second = client.post("/scan/validate", json={"token": qr_token}, headers=headers)
    assert second.status_code == 409
    detail = second.json()["detail"]
    assert detail["code"] == "ALREADY_USED"
    assert detail["used_at"] == original_used_at
    assert "Already scanned at " in detail["message"]

    db.expire_all()
    db_ticket = db.get(Ticket, ticket["id"])
    assert db_ticket.status == TicketStatus.USED
    assert db_ticket.scanned_by == seeded_actors["org_bc"].id


def test_participant_and_admin_cannot_scan_403(client: TestClient, seeded_actors: dict) -> None:
    ticket = _reserve_ticket(
        client,
        seeded_actors["event_bc"].id,
        seeded_actors["cat_bc_participant"].id,
        seeded_actors["student_1"],
    )
    for actor_key in ("student_1", "student_2", "admin"):
        res = client.post(
            "/scan/validate",
            json={"token": ticket["qr_token"]},
            headers=auth_headers(seeded_actors[actor_key]),
        )
        assert res.status_code == 403


def test_wrong_club_and_wrong_event_distinct_errors(
    client: TestClient, seeded_actors: dict
) -> None:
    ticket = _reserve_ticket(
        client,
        seeded_actors["event_bc"].id,
        seeded_actors["cat_bc_participant"].id,
        seeded_actors["student_1"],
    )

    # Different club organizer -> 403 WRONG_CLUB
    wrong_club = client.post(
        "/scan/validate",
        json={"token": ticket["qr_token"]},
        headers=auth_headers(seeded_actors["org_nx"]),
    )
    assert wrong_club.status_code == 403
    assert wrong_club.json()["detail"]["code"] == "WRONG_CLUB"

    # Right club organizer, but wrong event selected in scanner -> 409 WRONG_EVENT
    wrong_event = client.post(
        "/scan/validate",
        json={
            "token": ticket["qr_token"],
            "event_id": seeded_actors["event_nx"].id,
        },
        headers=auth_headers(seeded_actors["org_bc"]),
    )
    assert wrong_event.status_code == 409
    assert wrong_event.json()["detail"]["code"] == "WRONG_EVENT"


def test_malformed_tampered_and_missing_ticket_errors(
    client: TestClient, seeded_actors: dict
) -> None:
    headers = auth_headers(seeded_actors["org_bc"])

    # Malformed token -> 422 MALFORMED_TOKEN
    malformed = client.post("/scan/validate", json={"token": "not-a-valid-token"}, headers=headers)
    assert malformed.status_code == 422
    assert malformed.json()["detail"]["code"] == "MALFORMED_TOKEN"

    # Tampered signature -> 422 INVALID_SIGNATURE
    ticket = _reserve_ticket(
        client,
        seeded_actors["event_bc"].id,
        seeded_actors["cat_bc_participant"].id,
        seeded_actors["student_1"],
    )
    p, s = ticket["qr_token"].split(".")
    tampered_sig = ("A" if s[0] != "A" else "B") + s[1:]
    tampered = client.post("/scan/validate", json={"token": f"{p}.{tampered_sig}"}, headers=headers)
    assert tampered.status_code == 422
    assert tampered.json()["detail"]["code"] == "INVALID_SIGNATURE"

    # Properly signed token for a non-existent ticket -> 404 TICKET_NOT_FOUND
    ghost = Ticket(
        id=999999,
        event_id=seeded_actors["event_bc"].id,
        category_id=seeded_actors["cat_bc_participant"].id,
        participant_id=seeded_actors["student_1"].id,
        token_id="ghost-jti",
        status=TicketStatus.VALID,
        issued_at=datetime.now(timezone.utc),
    )
    ghost_token = qr_service.create_token(ghost)
    missing = client.post("/scan/validate", json={"token": ghost_token}, headers=headers)
    assert missing.status_code == 404
    assert missing.json()["detail"]["code"] == "TICKET_NOT_FOUND"


def test_concurrent_double_scan_only_one_succeeds(
    client: TestClient, seeded_actors: dict
) -> None:
    """Two simultaneous scans of the same ticket on PostgreSQL: exactly 1 succeeds (200) and 1 gets 409."""
    ticket = _reserve_ticket(
        client,
        seeded_actors["event_bc"].id,
        seeded_actors["cat_bc_participant"].id,
        seeded_actors["student_1"],
    )
    headers = auth_headers(seeded_actors["org_bc"])
    qr_token = ticket["qr_token"]

    barrier = Barrier(2)

    def _scan(_: int):
        barrier.wait()
        return client.post("/scan/validate", json={"token": qr_token}, headers=headers)

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(_scan, (1, 2)))

    statuses = sorted(r.status_code for r in responses)
    assert statuses == [200, 409], f"Expected [200, 409], got {statuses}"

    winner = next(r for r in responses if r.status_code == 200)
    loser = next(r for r in responses if r.status_code == 409)
    assert loser.json()["detail"]["code"] == "ALREADY_USED"
    assert loser.json()["detail"]["used_at"] == winner.json()["used_at"]
