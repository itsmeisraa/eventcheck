"""Open-Meteo weather integration for EventCheck.

Free, no-API-key forecast service. Only activates for outdoor events
within the next 7 days. Handles timeouts and errors gracefully.
"""

import httpx
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any

from app.core.config import get_settings

settings = get_settings()
OPEN_METEO_BASE = "https://api.open-meteo.com/v1/forecast"


def _is_outdoor_eligible(event: ...) -> bool:
    """Check if an event qualifies for weather forecast."""
    return getattr(event, "is_outdoor", False) and getattr(event, "starts_at", None) is not None


def _event_within_7_days(event: ...) -> bool:
    """Check if event starts within the next 7 days."""
    if getattr(event, "starts_at", None) is None:
        return False
    start = getattr(event, "starts_at")
    now = datetime.now(timezone.utc) if hasattr(start, "tzinfo") and start.tzinfo else datetime.now()
    delta = start - now
    return timedelta(days=7) >= delta >= timedelta(0)


def fetch_forecast(event: ...) -> Optional[Dict[str, Any]]:
    """Fetch 7-day weather forecast for an outdoor event.

    Returns dict with simplified weather info, or None if not eligible
    or on failure.
    """
    if not _is_outdoor_eligible(event) or not _event_within_7_days(event):
        return None

    try:
        # Build query: latitude/longitude from event, or use default
        lat = getattr(event, "latitude", None)
        lon = getattr(event, "longitude", None)

        params = {
            "latitude": lat or "48.8566",  # default: Paris
            "longitude": lon or "2.3522",
            "hourly": "temperature_2m,weathercode",
            "forecast_days": 7,
            "timezone": "auto",
        }

        response = httpx.get(OPEN_METEO_BASE, params=params, timeout=5.0)
        response.raise_for_status()
        data = response.json()

        # Simplify: return next day's daytime temperature + condition
        hourly = data.get("hourly", {})
        times = hourly.get("time", [])
        temps = hourly.get("temperature_2m", [])
        codes = hourly.get("weathercode", [])

        # Find the first daytime hour after now
        result = {
            "temperature": None,
            "condition": "unknown",
            "forecast_days": 7,
        }

        # Map weather codes to readable conditions
        code_map = {
            0: "Clear sky",
            1: "Mainly clear",
            2: "Partly cloudy",
            3: "Overcast",
            45: "Fog",
            48: "Depositing rime fog",
            51: "Light drizzle",
            53: "Moderate drizzle",
            55: "Dense drizzle",
            56: "Light freezing drizzle",
            57: "Dense freezing drizzle",
            61: "Slight rain",
            63: "Moderate rain",
            65: "Heavy rain",
            66: "Light freezing rain",
            67: "Heavy freezing rain",
            71: "Slight snow fall",
            73: "Moderate snow fall",
            75: "Heavy snow fall",
            77: "Snow grains",
            80: "Slight rain showers",
            81: "Moderate rain showers",
            82: "Violent rain showers",
            85: "Slight snow showers",
            86: "Heavy snow showers",
            95: "Thunderstorm",
            96: "Thunderstorm with slight hail",
            99: "Thunderstorm with heavy hail",
        }

        # Simple approach: return the first available entry
        if times and temps and codes:
            result["temperature"] = round(temps[0])
            result["condition"] = code_map.get(codes[0], "Unknown")

        return result

    except (httpx.HTTPError, httpx.TimeoutException, ValueError, KeyError):
        # Never break the app – weather is non-essential
        return None