"""Weather forecast route for outdoor events."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Event
from app.services.weather import fetch_forecast


router = APIRouter(prefix="/events", tags=["events"])


@router.get("/{event_id}/weather", summary="Get weather forecast for outdoor event")
def get_event_weather(
    event_id: int,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return simplified weather forecast for an outdoor event within 7 days.

    - Only activates when `event.is_outdoor = True`.
    - Event must start within the next 7 days.
    - Returns neutral message if outdoors but too far in future.
    - Gracefully handles API failures – ticket booking always works.
    """
    event = db.get(Event, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    # If not outdoor, immediately return neutral
    if not event.is_outdoor:
        return {"forecast": "This is an indoor event; no weather forecast available."}

    # If event starts beyond 7 days, return neutral
    from datetime import datetime, timedelta, timezone
    start = event.starts_at
    if start is None:
        return {"forecast": "This event has no start date; no weather forecast available."}
    now = datetime.now(timezone.utc) if hasattr(start, "tzinfo") and start.tzinfo else datetime.now()
    delta = start - now
    if delta > timedelta(days=7) or delta < timedelta(0):
        return {"forecast": "Event outside 7-day forecast window."}

    # Fetch from Open-Meteo
    forecast = fetch_forecast(event)
    if forecast is None:
        return {"forecast": "Weather forecast unavailable – service temporarily offline."}

    # Build human-readable response
    cond = forecast.get("condition", "unknown")
    temp = forecast.get("temperature")
    if temp is not None:
        return {
            "forecast": f"{cond}, temperature {temp}°C",
            "detail": f"Forecast for {event.title} on {event.starts_at},",
        }
    return {"forecast": cond, "detail": ""}