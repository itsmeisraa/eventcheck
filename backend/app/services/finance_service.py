"""Expense and event budget management service (strict Decimal arithmetic and RBAC)."""

from decimal import ROUND_HALF_UP, Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.permissions import assert_event_owner
from app.models import Event, EventBudget, Expense, User, UserRole
from app.schemas.finance import BudgetUpsert, ExpenseCreate

TWO_PLACES = Decimal("0.01")


def quantize_dzd(value: Decimal) -> Decimal:
    return Decimal(value).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def _get_event_or_404(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    return event


def assert_can_view_event_finance(user: User, event: Event) -> None:
    """Admin can read any club's finance data; Organizer only their own club."""
    if user.role == UserRole.ADMIN:
        return
    assert_event_owner(user, event)


def create_expense(
    db: Session,
    user: User,
    event_id: int,
    payload: ExpenseCreate,
) -> Expense:
    """Log a new DZD expense for an event owned by the organizer's club."""
    event = _get_event_or_404(db, event_id)
    assert_event_owner(user, event)

    expense = Expense(
        event_id=event.id,
        club_id=event.club_id,
        category=payload.category,
        amount=quantize_dzd(payload.amount),
        spent_on=payload.spent_on,
        note=payload.note.strip(),
        created_by=user.id,
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


def list_event_expenses(db: Session, user: User, event_id: int) -> list[Expense]:
    """List expenses for an event (owning organizer or read-only admin)."""
    event = _get_event_or_404(db, event_id)
    assert_can_view_event_finance(user, event)

    stmt = (
        select(Expense)
        .where(Expense.event_id == event_id)
        .order_by(Expense.spent_on.desc(), Expense.id.desc())
    )
    return list(db.execute(stmt).scalars().all())


def upsert_event_budget(
    db: Session,
    user: User,
    event_id: int,
    payload: BudgetUpsert,
) -> EventBudget:
    """Create or update the allocated DZD budget for an event owned by the organizer's club."""
    event = _get_event_or_404(db, event_id)
    assert_event_owner(user, event)

    amount = quantize_dzd(payload.amount)
    stmt = select(EventBudget).where(EventBudget.event_id == event_id).with_for_update()
    budget = db.execute(stmt).scalar_one_or_none()
    if budget is None:
        budget = EventBudget(event_id=event.id, amount=amount, updated_by=user.id)
        db.add(budget)
    else:
        budget.amount = amount
        budget.updated_by = user.id

    db.commit()
    db.refresh(budget)
    return budget
