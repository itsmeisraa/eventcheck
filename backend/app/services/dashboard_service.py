"""Participation dashboard analytics: N+1-free SQL aggregation of events and tickets."""

from fastapi import HTTPException, status
from sqlalchemy import case, distinct, func, select
from sqlalchemy.orm import Session

from app.core.permissions import assert_event_owner
from app.models import Club, Event, Ticket, TicketCategory, TicketStatus, User, UserRole
from app.schemas.dashboard import (
    AdminDashboard,
    CategoryDashboardRow,
    ClubDashboard,
    ClubDashboardRow,
    DashboardTotals,
    EventDashboard,
    EventDashboardRow,
)

CHECKED_IN = case((Ticket.status == TicketStatus.USED, 1), else_=0)


def as_int(value: object) -> int:
    """Coerce a SQL aggregate (None, int, Decimal) into a JSON-safe integer."""
    return 0 if value is None else int(value)


def remaining_seats(quota: int, reserved_count: int) -> int:
    """Free seats left in a category, never negative."""
    return max(int(quota) - int(reserved_count), 0)


def build_totals(
    events: int, participants: int, reservations: int, checkins: int
) -> DashboardTotals:
    """Build the four dashboard counters from raw aggregate values."""
    return DashboardTotals(
        events=as_int(events),
        participants=as_int(participants),
        reservations=as_int(reservations),
        checkins=as_int(checkins),
    )


def assert_can_view_event_dashboard(user: User, event: Event) -> None:
    """Admins may read any event; organizers only events of their own club."""
    if user.role != UserRole.ADMIN:
        assert_event_owner(user, event)


def get_admin_dashboard(db: Session) -> AdminDashboard:
    """Admin overview: one row per club, including clubs with no events yet."""
    clubs = list(db.execute(select(Club).order_by(Club.name, Club.id)).scalars().all())

    event_counts = {
        club_id: as_int(count)
        for club_id, count in db.execute(
            select(Event.club_id, func.count(Event.id)).group_by(Event.club_id)
        ).all()
    }
    ticket_stats = {
        club_id: (as_int(res), as_int(part), as_int(used))
        for club_id, res, part, used in db.execute(
            select(
                Event.club_id,
                func.count(Ticket.id),
                func.count(distinct(Ticket.participant_id)),
                func.coalesce(func.sum(CHECKED_IN), 0),
            )
            .join(Event, Ticket.event_id == Event.id)
            .group_by(Event.club_id)
        ).all()
    }
    unique_participants = as_int(
        db.execute(
            select(func.count(distinct(Ticket.participant_id))).select_from(Ticket)
        ).scalar_one()
    )

    rows: list[ClubDashboardRow] = []
    for club in clubs:
        reservations, participants, checkins = ticket_stats.get(club.id, (0, 0, 0))
        rows.append(
            ClubDashboardRow(
                club_id=club.id,
                club_name=club.name,
                club_color=club.color,
                events=event_counts.get(club.id, 0),
                participants=participants,
                reservations=reservations,
                checkins=checkins,
            )
        )

    return AdminDashboard(
        totals=build_totals(
            events=sum(row.events for row in rows),
            participants=unique_participants,
            reservations=sum(row.reservations for row in rows),
            checkins=sum(row.checkins for row in rows),
        ),
        clubs=rows,
    )


def get_club_dashboard(db: Session, user: User) -> ClubDashboard:
    """Organizer dashboard: their club's totals and a per-event breakdown."""
    if user.club_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organizer is not assigned to a club",
        )
    club = db.get(Club, user.club_id)
    if club is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Club not found")

    events = list(
        db.execute(
            select(Event).where(Event.club_id == club.id).order_by(Event.starts_at, Event.id)
        )
        .scalars()
        .all()
    )
    if not events:
        return ClubDashboard(
            club_id=club.id,
            club_name=club.name,
            totals=build_totals(0, 0, 0, 0),
            events=[],
        )

    event_ids = [event.id for event in events]
    ticket_stats = {
        event_id: (as_int(res), as_int(used))
        for event_id, res, used in db.execute(
            select(
                Ticket.event_id,
                func.count(Ticket.id),
                func.coalesce(func.sum(CHECKED_IN), 0),
            )
            .where(Ticket.event_id.in_(event_ids))
            .group_by(Ticket.event_id)
        ).all()
    }
    quota_stats = {
        event_id: (as_int(quota), as_int(reserved))
        for event_id, quota, reserved in db.execute(
            select(
                TicketCategory.event_id,
                func.coalesce(func.sum(TicketCategory.quota), 0),
                func.coalesce(func.sum(TicketCategory.reserved_count), 0),
            )
            .where(TicketCategory.event_id.in_(event_ids))
            .group_by(TicketCategory.event_id)
        ).all()
    }
    participants = as_int(
        db.execute(
            select(func.count(distinct(Ticket.participant_id)))
            .join(Event, Ticket.event_id == Event.id)
            .where(Event.club_id == club.id)
        ).scalar_one()
    )

    rows = [
        EventDashboardRow(
            event_id=event.id,
            title=event.title,
            starts_at=event.starts_at,
            venue=event.venue,
            reservations=ticket_stats.get(event.id, (0, 0))[0],
            checkins=ticket_stats.get(event.id, (0, 0))[1],
            remaining_quota=remaining_seats(*quota_stats.get(event.id, (0, 0))),
        )
        for event in events
    ]

    return ClubDashboard(
        club_id=club.id,
        club_name=club.name,
        totals=build_totals(
            events=len(rows),
            participants=participants,
            reservations=sum(row.reservations for row in rows),
            checkins=sum(row.checkins for row in rows),
        ),
        events=rows,
    )


def get_event_dashboard(db: Session, user: User, event_id: int) -> EventDashboard:
    """Detailed participation breakdown of a single event by ticket category."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    assert_can_view_event_dashboard(user, event)

    categories = list(
        db.execute(
            select(TicketCategory)
            .where(TicketCategory.event_id == event_id)
            .order_by(TicketCategory.id)
        )
        .scalars()
        .all()
    )
    ticket_stats = {
        category_id: (as_int(res), as_int(used))
        for category_id, res, used in db.execute(
            select(
                Ticket.category_id,
                func.count(Ticket.id),
                func.coalesce(func.sum(CHECKED_IN), 0),
            )
            .where(Ticket.event_id == event_id)
            .group_by(Ticket.category_id)
        ).all()
    }
    participants = as_int(
        db.execute(
            select(func.count(distinct(Ticket.participant_id))).where(Ticket.event_id == event_id)
        ).scalar_one()
    )

    rows = [
        CategoryDashboardRow(
            category_id=category.id,
            name=category.name,
            quota=category.quota,
            reserved_count=category.reserved_count,
            remaining=remaining_seats(category.quota, category.reserved_count),
        )
        for category in categories
    ]

    return EventDashboard(
        event_id=event.id,
        title=event.title,
        totals=build_totals(
            events=1,
            participants=participants,
            reservations=sum(row.reserved_count for row in rows),
            checkins=sum(ticket_stats.get(row.category_id, (0, 0))[1] for row in rows),
        ),
        categories=rows,
    )
