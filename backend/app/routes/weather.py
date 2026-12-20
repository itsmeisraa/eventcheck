"""HTTP route exposing optional Open-Meteo forecasts for eligible outdoor events."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.weather import WeatherResponse
from app.services import event_service, weather_service

router = APIRouter(prefix="/events", tags=["Weather"])


@router.get("/{event_id}/weather", response_model=WeatherResponse)
def get_event_weather(event_id: int, db: Session = Depends(get_db)) -> WeatherResponse:
    event = event_service.get_event_by_id(db, event_id)
    return weather_service.fetch_event_weather(event)
