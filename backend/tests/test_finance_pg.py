"""Real PostgreSQL integration tests for expenses, budgets, RBAC, and aggregated insights."""

from datetime import date

from fastapi.testclient import TestClient

from tests.conftest import auth_headers


def test_organizer_logs_expenses_and_budget_decimal_strings(
    client: TestClient, seeded_actors: dict
) -> None:
    event = seeded_actors["event_bc"]
    headers = auth_headers(seeded_actors["org_bc"])

    # Set budget (200)
    b_res = client.put(f"/events/{event.id}/budget", json={"amount": "10000.00"}, headers=headers)
    assert b_res.status_code == 200, b_res.text
    assert b_res.json()["amount"] == "10000.00"
    assert isinstance(b_res.json()["amount"], str)
    assert b_res.json()["currency"] == "DZD"

    # Log two expenses summing to 12500.50 (triggers overspending!)
    e1 = client.post(
        f"/events/{event.id}/expenses",
        json={
            "category": "FOOD",
            "amount": "7500.25",
            "spent_on": str(date.today()),
            "note": "Catering",
        },
        headers=headers,
    )
    assert e1.status_code == 201
    assert e1.json()["amount"] == "7500.25"
    assert isinstance(e1.json()["amount"], str)

    e2 = client.post(
        f"/events/{event.id}/expenses",
        json={
            "category": "PRIZES",
            "amount": "5000.25",
            "spent_on": str(date.today()),
            "note": "Trophies",
        },
        headers=headers,
    )
    assert e2.status_code == 201

    # Invalid <= 0 amount rejected (422)
    bad = client.post(
        f"/events/{event.id}/expenses",
        json={"category": "OTHER", "amount": "0.00", "spent_on": str(date.today())},
        headers=headers,
    )
    assert bad.status_code == 422

    # Reserve 1 ticket (not scanned yet -> 0 checked-in attendees)
    ticket_res = client.post(
        f"/events/{event.id}/reservations",
        json={"category_id": seeded_actors["cat_bc_participant"].id},
        headers=auth_headers(seeded_actors["student_1"]),
    )
    assert ticket_res.status_code == 201

    # Event insight before check-in: cost_per_attendee is None, overspending True
    ev_insight = client.get(f"/insights/events/{event.id}", headers=headers)
    assert ev_insight.status_code == 200
    body = ev_insight.json()
    assert body["budget"] == "10000.00"
    assert body["spent"] == "12500.50"
    assert body["remaining"] == "-2500.50"
    assert body["budget_used_percent"] == "125.01"
    assert body["is_overspending"] is True
    assert body["registered_count"] == 1
    assert body["checked_in_count"] == 0
    assert body["cost_per_attendee"] is None

    # Check in ticket -> cost_per_attendee becomes 12500.50, attendance_rate 100.00
    scan = client.post(
        "/scan/validate",
        json={"token": ticket_res.json()["qr_token"]},
        headers=headers,
    )
    assert scan.status_code == 200

    ev_after = client.get(f"/insights/events/{event.id}", headers=headers).json()
    assert ev_after["checked_in_count"] == 1
    assert ev_after["attendance_rate_pct"] == "100.00"
    assert ev_after["cost_per_attendee"] == "12500.50"

    # Organizer club insights & Admin overview insights
    club_dash = client.get("/insights/club", headers=headers)
    assert club_dash.status_code == 200
    assert club_dash.json()["scope"] == "club"
    assert club_dash.json()["total_spent"] == "12500.50"

    overview = client.get("/insights/overview", headers=auth_headers(seeded_actors["admin"]))
    assert overview.status_code == 200
    assert overview.json()["scope"] == "all"
    assert len(overview.json()["spend_by_club"]) == 2


def test_finance_rbac_ownership_and_admin_readonly(
    client: TestClient, seeded_actors: dict
) -> None:
    bc_event_id = seeded_actors["event_bc"].id

    # Cross-club organizer cannot add expenses, read expenses, or set budget (403)
    org_nx = auth_headers(seeded_actors["org_nx"])
    assert (
        client.post(
            f"/events/{bc_event_id}/expenses",
            json={"category": "SWAG", "amount": "500.00", "spent_on": str(date.today())},
            headers=org_nx,
        ).status_code
        == 403
    )
    assert client.get(f"/events/{bc_event_id}/expenses", headers=org_nx).status_code == 403
    assert (
        client.put(
            f"/events/{bc_event_id}/budget",
            json={"amount": "1000.00"},
            headers=org_nx,
        ).status_code
        == 403
    )
    assert client.get(f"/insights/events/{bc_event_id}", headers=org_nx).status_code == 403
    assert client.get("/insights/overview", headers=org_nx).status_code == 403

    # Admin is strictly read-only (403 on write, 200 on read)
    admin_hdrs = auth_headers(seeded_actors["admin"])
    assert (
        client.post(
            f"/events/{bc_event_id}/expenses",
            json={"category": "SWAG", "amount": "500.00", "spent_on": str(date.today())},
            headers=admin_hdrs,
        ).status_code
        == 403
    )
    assert (
        client.put(
            f"/events/{bc_event_id}/budget",
            json={"amount": "1000.00"},
            headers=admin_hdrs,
        ).status_code
        == 403
    )
    assert client.get(f"/events/{bc_event_id}/expenses", headers=admin_hdrs).status_code == 200
    assert client.get(f"/insights/events/{bc_event_id}", headers=admin_hdrs).status_code == 200
    assert client.get("/insights/club", headers=admin_hdrs).status_code == 403

    # Participant is blocked from all finance & insight endpoints (403)
    stu_hdrs = auth_headers(seeded_actors["student_1"])
    assert client.get(f"/events/{bc_event_id}/expenses", headers=stu_hdrs).status_code == 403
    assert client.get("/insights/club", headers=stu_hdrs).status_code == 403
    assert client.get("/insights/overview", headers=stu_hdrs).status_code == 403
