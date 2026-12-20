"""HTTP routes for event expenses, event budgets, and finance/attendance insights."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.permissions import (
    require_admin,
    require_organizer,
    require_organizer_or_admin,
)
from app.models import User
from app.schemas.finance import (
    BudgetUpsert,
    ClubDashboardInsight,
    EventBudgetRead,
    EventInsight,
    ExpenseCreate,
    ExpenseRead,
)
from app.services import finance_service, insights_service

event_finance_router = APIRouter(prefix="/events", tags=["Finance"])
insights_router = APIRouter(prefix="/insights", tags=["Insights"])


@event_finance_router.post(
    "/{event_id}/expenses",
    response_model=ExpenseRead,
    status_code=status.HTTP_201_CREATED,
)
def create_expense(
    event_id: int,
    payload: ExpenseCreate,
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> ExpenseRead:
    expense = finance_service.create_expense(db, current_user, event_id, payload)
    return ExpenseRead.model_validate(expense)


@event_finance_router.get("/{event_id}/expenses", response_model=list[ExpenseRead])
def list_expenses(
    event_id: int,
    current_user: User = Depends(require_organizer_or_admin),
    db: Session = Depends(get_db),
) -> list[ExpenseRead]:
    expenses = finance_service.list_event_expenses(db, current_user, event_id)
    return [ExpenseRead.model_validate(exp) for exp in expenses]


@event_finance_router.put("/{event_id}/budget", response_model=EventBudgetRead)
def upsert_budget(
    event_id: int,
    payload: BudgetUpsert,
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> EventBudgetRead:
    budget = finance_service.upsert_event_budget(db, current_user, event_id, payload)
    return EventBudgetRead.model_validate(budget)


@insights_router.get("/club", response_model=ClubDashboardInsight)
def get_club_insights(
    current_user: User = Depends(require_organizer),
    db: Session = Depends(get_db),
) -> ClubDashboardInsight:
    return insights_service.get_club_insights(db, current_user)


@insights_router.get("/overview", response_model=ClubDashboardInsight)
def get_overview_insights(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ClubDashboardInsight:
    return insights_service.get_overview_insights(db)


@insights_router.get("/events/{event_id}", response_model=EventInsight)
def get_event_insight(
    event_id: int,
    current_user: User = Depends(require_organizer_or_admin),
    db: Session = Depends(get_db),
) -> EventInsight:
    return insights_service.get_event_insight(db, current_user, event_id)
