"""Pure unit tests for the dashboard count helpers (no database required)."""

from app.services.dashboard_service import as_int, build_totals, remaining_seats


def test_remaining_seats_never_negative() -> None:
    assert remaining_seats(50, 12) == 38
    assert remaining_seats(50, 50) == 0
    assert remaining_seats(50, 60) == 0
    assert remaining_seats(0, 0) == 0


def test_as_int_coerces_sql_aggregates() -> None:
    assert as_int(None) == 0
    assert as_int(7) == 7
    assert as_int("12") == 12


def test_build_totals_returns_plain_integers() -> None:
    totals = build_totals(None, "3", 5, 2)
    assert totals.model_dump() == {
        "events": 0,
        "participants": 3,
        "reservations": 5,
        "checkins": 2,
    }
    assert all(isinstance(value, int) for value in totals.model_dump().values())
