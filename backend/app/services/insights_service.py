"""Club finance & attendance analytics: pure Decimal math + N+1-free SQL aggregations."""

from collections import defaultdict
from collections.abc import Iterable
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from fastapi import HTTPException, status
from sqlalchemy import case, extract, func, select
from sqlalchemy.orm import Session, joinedload

from app.models import (
    Club,
    Event,
    EventBudget,
    EventType,
    Expense,
    ExpenseCategory,
    Ticket,
    TicketStatus,
    User,
)
from app.schemas.finance import (
    CategorySpend,
    ClubDashboardInsight,
    ClubSpend,
    EventInsight,
    EventTypeAttendance,
    MonthlySpend,
)
from app.services.finance_service import assert_can_view_event_finance

ZERO = Decimal("0.00")
HUNDRED = Decimal("100")
TWO_PLACES = Decimal("0.01")


# ---------------------------------------------------------------------------
# Pure, testable calculation helpers (Decimal only, zero float arithmetic)
# ---------------------------------------------------------------------------


def quantize_decimal(value: Decimal) -> Decimal:
    return Decimal(value).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def cost_per_attendee(total_spent: Decimal, checked_in_count: int) -> Decimal | None:
    """Return exact spent / checked_in rounded to 0.01 DZD, or None if 0 attendees."""
    if checked_in_count <= 0:
        return None
    return quantize_decimal(Decimal(total_spent) / Decimal(checked_in_count))


def budget_vs_spent(budget: Decimal, spent: Decimal) -> tuple[Decimal, Decimal, Decimal]:
    """Return (budget, spent, remaining) quantized to 0.01 DZD (remaining may be negative)."""
    b = quantize_decimal(budget)
    s = quantize_decimal(spent)
    return b, s, quantize_decimal(b - s)


def budget_used_percent(budget: Decimal, spent: Decimal) -> Decimal | None:
    """Return percentage of budget consumed (0.01 precision), or None if budget <= 0."""
    b = Decimal(budget)
    if b <= 0:
        return None
    return quantize_decimal((Decimal(spent) / b) * HUNDRED)


def attendance_rate(checked_in_count: int, registered_count: int) -> Decimal:
    """Return checked_in / registered as a percentage (0.00 if no registrations)."""
    if registered_count <= 0:
        return ZERO
    return quantize_decimal((Decimal(checked_in_count) / Decimal(registered_count)) * HUNDRED)


def is_overspending(budget: Decimal, spent: Decimal) -> bool:
    """True when actual spending strictly exceeds the allocated budget."""
    return Decimal(spent) > Decimal(budget)


def spend_by_category(
    rows: Iterable[tuple[ExpenseCategory, Decimal]],
) -> list[CategorySpend]:
    """Aggregate (category, amount) rows descending by spend."""
    totals: dict[ExpenseCategory, Decimal] = defaultdict(lambda: ZERO)
    for category, amount in rows:
        totals[category] += Decimal(amount)
    ordered = sorted(totals.items(), key=lambda item: (-item[1], item[0].value))
    return [CategorySpend(category=cat, total_spent=quantize_decimal(val)) for cat, val in ordered]


def monthly_spend(rows: Iterable[tuple[date, Decimal]]) -> list[MonthlySpend]:
    """Aggregate (spent_on, amount) rows into chronological YYYY-MM buckets."""
    totals: dict[str, Decimal] = defaultdict(lambda: ZERO)
    for spent_on, amount in rows:
        key = f"{spent_on.year:04d}-{spent_on.month:02d}"
        totals[key] += Decimal(amount)
    return [
        MonthlySpend(month=month, total_spent=quantize_decimal(totals[month]))
        for month in sorted(totals.keys())
    ]


def spend_by_club(rows: Iterable[tuple[int, Decimal]]) -> dict[int, Decimal]:
    """Aggregate (club_id, amount) pairs into exact Decimal totals."""
    totals: dict[int, Decimal] = defaultdict(lambda: ZERO)
    for club_id, amount in rows:
        totals[club_id] += Decimal(amount)
    return {cid: quantize_decimal(val) for cid, val in totals.items()}


# ---------------------------------------------------------------------------
# Aggregated SQL queries (no N+1 loops)
# ---------------------------------------------------------------------------


def _build_dashboard(db: Session, *, club_id: int | None) -> ClubDashboardInsight:
    # 1. Fetch events + clubs + budgets in one query
    events_stmt = (
        select(Event)
        .options(joinedload(Event.club), joinedload(Event.budget))
        .order_by(Event.starts_at.asc(), Event.id.asc())
    )
    if club_id is not None:
        events_stmt = events_stmt.where(Event.club_id == club_id)
    events = list(db.execute(events_stmt).scalars().all())
    event_ids = [e.id for e in events]

    # 2. Fetch clubs (for Admin comparison even if a club has 0 events yet)
    clubs_stmt = select(Club).order_by(Club.name.asc())
    if club_id is not None:
        clubs_stmt = clubs_stmt.where(Club.id == club_id)
    clubs = list(db.execute(clubs_stmt).scalars().all())

    if event_ids:
        # 3. Spent per event (1 aggregated query)
        spent_by_event_rows = db.execute(
            select(Expense.event_id, func.coalesce(func.sum(Expense.amount), 0))
            .where(Expense.event_id.in_(event_ids))
            .group_by(Expense.event_id)
        ).all()
        spent_by_event = {eid: quantize_decimal(Decimal(total)) for eid, total in spent_by_event_rows}

        # 4. Registered & checked-in counts per event (1 aggregated query)
        ticket_counts_rows = db.execute(
            select(
                Ticket.event_id,
                func.count(Ticket.id),
                func.coalesce(
                    func.sum(case((Ticket.status == TicketStatus.USED, 1), else_=0)),
                    0,
                ),
            )
            .where(Ticket.event_id.in_(event_ids))
            .group_by(Ticket.event_id)
        ).all()
        tickets_by_event = {
            eid: (int(reg), int(used)) for eid, reg, used in ticket_counts_rows
        }

        # 5. Spend by category (1 aggregated query)
        cat_rows = db.execute(
            select(Expense.category, func.coalesce(func.sum(Expense.amount), 0))
            .where(Expense.event_id.in_(event_ids))
            .group_by(Expense.category)
        ).all()
        cat_agg = spend_by_category([(c, Decimal(s)) for c, s in cat_rows])

        # 6. Monthly spend using portable year/month extract (1 aggregated query)
        month_rows = db.execute(
            select(
                extract("year", Expense.spent_on).label("yr"),
                extract("month", Expense.spent_on).label("mo"),
                func.coalesce(func.sum(Expense.amount), 0),
            )
            .where(Expense.event_id.in_(event_ids))
            .group_by("yr", "mo")
            .order_by("yr", "mo")
        ).all()
        month_agg = [
            MonthlySpend(
                month=f"{int(yr):04d}-{int(mo):02d}",
                total_spent=quantize_decimal(Decimal(total)),
            )
            for yr, mo, total in month_rows
        ]
    else:
        spent_by_event = {}
        tickets_by_event = {}
        cat_agg = []
        month_agg = []

    event_insights: list[EventInsight] = []
    total_budget = ZERO
    total_spent = ZERO
    total_registered = 0
    total_checked_in = 0

    club_buckets: dict[int, dict] = {
        c.id: {
            "club": c,
            "events_count": 0,
            "budget": ZERO,
            "spent": ZERO,
            "registered": 0,
            "checked_in": 0,
        }
        for c in clubs
    }
    type_buckets: dict[EventType, dict] = {}

    for ev in events:
        ev_budget = Decimal(ev.budget.amount) if ev.budget is not None else ZERO
        ev_spent = spent_by_event.get(ev.id, ZERO)
        ev_reg, ev_used = tickets_by_event.get(ev.id, (0, 0))
        b, s, rem = budget_vs_spent(ev_budget, ev_spent)

        event_insights.append(
            EventInsight(
                event_id=ev.id,
                event_title=ev.title,
                event_type=ev.event_type,
                club_id=ev.club_id,
                club_name=ev.club.name,
                club_color=ev.club.color,
                starts_at=ev.starts_at,
                budget=b,
                spent=s,
                remaining=rem,
                budget_used_percent=budget_used_percent(b, s),
                is_overspending=is_overspending(b, s),
                registered_count=ev_reg,
                checked_in_count=ev_used,
                attendance_rate_pct=attendance_rate(ev_used, ev_reg),
                cost_per_attendee=cost_per_attendee(s, ev_used),
            )
        )

        total_budget += b
        total_spent += s
        total_registered += ev_reg
        total_checked_in += ev_used

        cb = club_buckets[ev.club_id]
        cb["events_count"] += 1
        cb["budget"] += b
        cb["spent"] += s
        cb["registered"] += ev_reg
        cb["checked_in"] += ev_used

        tb = type_buckets.setdefault(
            ev.event_type, {"events_count": 0, "registered": 0, "checked_in": 0}
        )
        tb["events_count"] += 1
        tb["registered"] += ev_reg
        tb["checked_in"] += ev_used

    club_comparison = [
        ClubSpend(
            club_id=cb["club"].id,
            club_name=cb["club"].name,
            club_slug=cb["club"].slug,
            club_color=cb["club"].color,
            events_count=cb["events_count"],
            total_budget=budget_vs_spent(cb["budget"], cb["spent"])[0],
            total_spent=budget_vs_spent(cb["budget"], cb["spent"])[1],
            remaining=budget_vs_spent(cb["budget"], cb["spent"])[2],
            budget_used_percent=budget_used_percent(cb["budget"], cb["spent"]),
            is_overspending=is_overspending(cb["budget"], cb["spent"]),
            total_registered=cb["registered"],
            total_checked_in=cb["checked_in"],
            attendance_rate_pct=attendance_rate(cb["checked_in"], cb["registered"]),
            avg_cost_per_attendee=cost_per_attendee(cb["spent"], cb["checked_in"]),
        )
        for cb in club_buckets.values()
    ]

    type_attendance = [
        EventTypeAttendance(
            event_type=etype,
            events_count=data["events_count"],
            total_registered=data["registered"],
            total_checked_in=data["checked_in"],
            attendance_rate_pct=attendance_rate(data["checked_in"], data["registered"]),
        )
        for etype, data in sorted(type_buckets.items(), key=lambda item: item[0].value)
    ]

    b_tot, s_tot, rem_tot = budget_vs_spent(total_budget, total_spent)
    club_name = clubs[0].name if (club_id is not None and clubs) else None

    return ClubDashboardInsight(
        scope="club" if club_id is not None else "all",
        club_id=club_id,
        club_name=club_name,
        total_budget=b_tot,
        total_spent=s_tot,
        remaining=rem_tot,
        budget_used_percent=budget_used_percent(b_tot, s_tot),
        is_overspending=is_overspending(b_tot, s_tot),
        events_count=len(events),
        total_registered=total_registered,
        total_checked_in=total_checked_in,
        attendance_rate_pct=attendance_rate(total_checked_in, total_registered),
        avg_cost_per_attendee=cost_per_attendee(s_tot, total_checked_in),
        spend_by_category=cat_agg,
        monthly_spend=month_agg,
        budget_vs_spent_by_event=event_insights,
        attendance_by_event_type=type_attendance,
        spend_by_club=club_comparison,
    )


def get_club_insights(db: Session, user: User) -> ClubDashboardInsight:
    """Organizer-scoped dashboard analytics for their own club."""
    if user.club_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organizer is not assigned to a club",
        )
    return _build_dashboard(db, club_id=user.club_id)


def get_overview_insights(db: Session) -> ClubDashboardInsight:
    """Admin read-only overview comparing all ESTIN clubs."""
    return _build_dashboard(db, club_id=None)


def get_event_insight(db: Session, user: User, event_id: int) -> EventInsight:
    """Detailed finance and attendance insight for a single event."""
    stmt = (
        select(Event)
        .options(joinedload(Event.club), joinedload(Event.budget))
        .where(Event.id == event_id)
    )
    event = db.execute(stmt).scalar_one_or_none()
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    assert_can_view_event_finance(user, event)

    budget_val = Decimal(event.budget.amount) if event.budget is not None else ZERO
    cat_rows = db.execute(
        select(Expense.category, func.coalesce(func.sum(Expense.amount), 0))
        .where(Expense.event_id == event_id)
        .group_by(Expense.category)
    ).all()
    cat_agg = spend_by_category([(c, Decimal(s)) for c, s in cat_rows])
    spent_val = sum((c.total_spent for c in cat_agg), ZERO)

    reg_count, used_count = db.execute(
        select(
            func.count(Ticket.id),
            func.coalesce(
                func.sum(case((Ticket.status == TicketStatus.USED, 1), else_=0)),
                0,
            ),
        ).where(Ticket.event_id == event_id)
    ).one()

    b, s, rem = budget_vs_spent(budget_val, spent_val)
    return EventInsight(
        event_id=event.id,
        event_title=event.title,
        event_type=event.event_type,
        club_id=event.club_id,
        club_name=event.club.name,
        club_color=event.club.color,
        starts_at=event.starts_at,
        budget=b,
        spent=s,
        remaining=rem,
        budget_used_percent=budget_used_percent(b, s),
        is_overspending=is_overspending(b, s),
        registered_count=int(reg_count),
        checked_in_count=int(used_count),
        attendance_rate_pct=attendance_rate(int(used_count), int(reg_count)),
        cost_per_attendee=cost_per_attendee(s, int(used_count)),
        spend_by_category=cat_agg,
    )
