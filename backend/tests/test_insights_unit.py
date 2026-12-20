"""Unit tests for Decimal budget/insight calculations and strict string serialization."""

from datetime import date, datetime, timezone
from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.models import ExpenseCategory
from app.schemas.finance import BudgetUpsert, ExpenseCreate, ExpenseRead
from app.services import insights_service


def test_decimal_rounding_and_no_float_artifacts() -> None:
    # Classic float trap: 0.1 + 0.2 == 0.30000000000000004
    budget, spent, remaining = insights_service.budget_vs_spent(
        Decimal("100.00"), Decimal("0.10") + Decimal("0.20")
    )
    assert budget == Decimal("100.00")
    assert spent == Decimal("0.30")
    assert remaining == Decimal("99.70")

    # ROUND_HALF_UP check: 100.00 / 3 = 33.3333..., 100.00 / 6 = 16.6666... -> 16.67
    assert insights_service.cost_per_attendee(Decimal("100.00"), 3) == Decimal("33.33")
    assert insights_service.cost_per_attendee(Decimal("100.00"), 6) == Decimal("16.67")


def test_zero_attendee_and_zero_budget_safe() -> None:
    assert insights_service.cost_per_attendee(Decimal("25000.00"), 0) is None
    assert insights_service.cost_per_attendee(Decimal("25000.00"), -1) is None
    assert insights_service.budget_used_percent(Decimal("0.00"), Decimal("100.00")) is None
    assert insights_service.attendance_rate(0, 0) == Decimal("0.00")


def test_overspending_and_budget_percent() -> None:
    assert insights_service.is_overspending(Decimal("50000.00"), Decimal("49999.99")) is False
    assert insights_service.is_overspending(Decimal("50000.00"), Decimal("50000.00")) is False
    assert insights_service.is_overspending(Decimal("50000.00"), Decimal("50000.01")) is True

    _, _, remaining = insights_service.budget_vs_spent(Decimal("10000.00"), Decimal("12500.50"))
    assert remaining == Decimal("-2500.50")
    assert insights_service.budget_used_percent(Decimal("10000.00"), Decimal("12500.50")) == Decimal(
        "125.01"
    )
    assert insights_service.attendance_rate(37, 50) == Decimal("74.00")


def test_aggregations_by_category_month_and_club() -> None:
    cats = insights_service.spend_by_category(
        [
            (ExpenseCategory.FOOD, Decimal("1200.50")),
            (ExpenseCategory.PRIZES, Decimal("5000.00")),
            (ExpenseCategory.FOOD, Decimal("800.25")),
        ]
    )
    assert cats[0].category == ExpenseCategory.PRIZES
    assert cats[0].total_spent == Decimal("5000.00")
    assert cats[1].category == ExpenseCategory.FOOD
    assert cats[1].total_spent == Decimal("2000.75")

    months = insights_service.monthly_spend(
        [
            (date(2026, 12, 5), Decimal("1000.00")),
            (date(2026, 11, 20), Decimal("3000.00")),
            (date(2026, 12, 18), Decimal("500.50")),
        ]
    )
    assert [(m.month, m.total_spent) for m in months] == [
        ("2026-11", Decimal("3000.00")),
        ("2026-12", Decimal("1500.50")),
    ]

    by_club = insights_service.spend_by_club(
        [(1, Decimal("100.10")), (2, Decimal("200.00")), (1, Decimal("49.90"))]
    )
    assert by_club == {1: Decimal("150.00"), 2: Decimal("200.00")}


@pytest.mark.parametrize("bad_amount", [Decimal("0"), Decimal("0.00"), Decimal("-150.00")])
def test_schema_rejects_non_positive_amounts(bad_amount: Decimal) -> None:
    with pytest.raises(ValidationError):
        ExpenseCreate(category=ExpenseCategory.FOOD, amount=bad_amount, spent_on=date(2026, 12, 20))
    with pytest.raises(ValidationError):
        BudgetUpsert(amount=bad_amount)


def test_money_serializes_as_exact_string_never_float() -> None:
    item = ExpenseRead(
        id=1,
        event_id=2,
        club_id=3,
        category=ExpenseCategory.FOOD,
        amount=Decimal("12500.5"),
        spent_on=date(2026, 12, 20),
        note="Snacks",
        created_by=1,
        created_at=datetime(2026, 12, 20, 10, 0, tzinfo=timezone.utc),
    )
    dumped = item.model_dump(mode="json")
    assert dumped["amount"] == "12500.50"
    assert isinstance(dumped["amount"], str)
    assert dumped["currency"] == "DZD"
