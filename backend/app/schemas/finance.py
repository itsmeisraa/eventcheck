"""Pydantic schemas for DZD expenses, budgets, and finance insights (Decimal serialized as strings)."""

from datetime import date, datetime
from decimal import ROUND_HALF_UP, Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer

from app.models.enums import EventType, ExpenseCategory

TWO_PLACES = Decimal("0.01")


def _fmt_decimal_str(value: Decimal) -> str:
    return f"{Decimal(value).quantize(TWO_PLACES, rounding=ROUND_HALF_UP):.2f}"


MoneyStr = Annotated[
    Decimal,
    PlainSerializer(_fmt_decimal_str, return_type=str, when_used="json"),
]
PctStr = Annotated[
    Decimal,
    PlainSerializer(_fmt_decimal_str, return_type=str, when_used="json"),
]


class ExpenseCreate(BaseModel):
    category: ExpenseCategory
    amount: Decimal = Field(gt=Decimal("0"), max_digits=12, decimal_places=2)
    spent_on: date
    note: str = Field(default="", max_length=500)


class ExpenseRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    club_id: int
    category: ExpenseCategory
    amount: MoneyStr
    currency: Literal["DZD"] = "DZD"
    spent_on: date
    note: str
    created_by: int | None
    created_at: datetime


class BudgetUpsert(BaseModel):
    amount: Decimal = Field(gt=Decimal("0"), max_digits=12, decimal_places=2)


class EventBudgetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    event_id: int
    amount: MoneyStr
    currency: Literal["DZD"] = "DZD"
    updated_by: int | None
    updated_at: datetime


class CategorySpend(BaseModel):
    category: ExpenseCategory
    total_spent: MoneyStr


class MonthlySpend(BaseModel):
    month: str
    total_spent: MoneyStr


class ClubSpend(BaseModel):
    club_id: int
    club_name: str
    club_slug: str
    club_color: str
    events_count: int
    total_budget: MoneyStr
    total_spent: MoneyStr
    remaining: MoneyStr
    budget_used_percent: PctStr | None
    is_overspending: bool
    total_registered: int
    total_checked_in: int
    attendance_rate_pct: PctStr
    avg_cost_per_attendee: MoneyStr | None


class EventTypeAttendance(BaseModel):
    event_type: EventType
    events_count: int
    total_registered: int
    total_checked_in: int
    attendance_rate_pct: PctStr


class EventInsight(BaseModel):
    event_id: int
    event_title: str
    event_type: EventType
    club_id: int
    club_name: str
    club_color: str
    starts_at: datetime
    currency: Literal["DZD"] = "DZD"
    budget: MoneyStr
    spent: MoneyStr
    remaining: MoneyStr
    budget_used_percent: PctStr | None
    is_overspending: bool
    registered_count: int
    checked_in_count: int
    attendance_rate_pct: PctStr
    cost_per_attendee: MoneyStr | None
    spend_by_category: list[CategorySpend] = Field(default_factory=list)


class ClubDashboardInsight(BaseModel):
    currency: Literal["DZD"] = "DZD"
    scope: Literal["club", "all"]
    club_id: int | None = None
    club_name: str | None = None
    total_budget: MoneyStr
    total_spent: MoneyStr
    remaining: MoneyStr
    budget_used_percent: PctStr | None
    is_overspending: bool
    events_count: int
    total_registered: int
    total_checked_in: int
    attendance_rate_pct: PctStr
    avg_cost_per_attendee: MoneyStr | None
    spend_by_category: list[CategorySpend] = Field(default_factory=list)
    monthly_spend: list[MonthlySpend] = Field(default_factory=list)
    budget_vs_spent_by_event: list[EventInsight] = Field(default_factory=list)
    attendance_by_event_type: list[EventTypeAttendance] = Field(default_factory=list)
    spend_by_club: list[ClubSpend] = Field(default_factory=list)
