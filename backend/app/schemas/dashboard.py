"""Pydantic schemas for the participation dashboard (plain integer counts)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class DashboardTotals(BaseModel):
    events: int
    participants: int
    reservations: int
    checkins: int


class ClubDashboardRow(BaseModel):
    club_id: int
    club_name: str
    club_color: str
    events: int
    participants: int
    reservations: int
    checkins: int


class AdminDashboard(BaseModel):
    scope: Literal["all"] = "all"
    totals: DashboardTotals
    clubs: list[ClubDashboardRow]


class EventDashboardRow(BaseModel):
    event_id: int
    title: str
    starts_at: datetime
    venue: str
    reservations: int
    checkins: int
    remaining_quota: int


class ClubDashboard(BaseModel):
    scope: Literal["club"] = "club"
    club_id: int
    club_name: str
    totals: DashboardTotals
    events: list[EventDashboardRow]


class CategoryDashboardRow(BaseModel):
    category_id: int
    name: str
    quota: int
    reserved_count: int
    remaining: int


class EventDashboard(BaseModel):
    event_id: int
    title: str
    totals: DashboardTotals
    categories: list[CategoryDashboardRow]
