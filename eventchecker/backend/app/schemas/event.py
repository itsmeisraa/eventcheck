"""Pydantic schemas for Event model."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class EventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    venue: Optional[str] = Field(None, max_length=300)
    starts_at: datetime
    is_outdoor: bool = False
    latitude: Optional[str] = Field(None, max_length=50)
    longitude: Optional[str] = Field(None, max_length=50)


class EventPublic(BaseModel):
    id: int
    title: str
    description: Optional[str]
    venue: Optional[str]
    starts_at: datetime
    is_outdoor: bool
    latitude: Optional[str]
    longitude: Optional[str]
    organizer_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class EventWithCategories(BaseModel):
    event: EventPublic
    categories: list["CategoryPublic"] = []

    class Config:
        from_attributes = True


class CategoryPublic(BaseModel):
    id: int
    name: str
    quota: int
    price: Optional[str] = None
    reserved: int = 0
    available: int = 0

    class Config:
        from_attributes = True