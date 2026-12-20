"""Open-Meteo weather forecast service with pure eligibility, TTL cache, and graceful fallback."""

import threading
import time
from datetime import datetime, timedelta, timezone

import httpx

from app.core.config import get_settings
from app.models import Event
from app.schemas.weather import WeatherForecast, WeatherResponse

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
FORECAST_WINDOW_DAYS = 7

_WMO_CONDITIONS: dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
}

_cache_lock = threading.Lock()
_weather_cache: dict[tuple[float, float, str], tuple[float, WeatherForecast]] = {}


def clear_weather_cache() -> None:
    """Clear the in-memory weather cache (used by unit tests)."""
    with _cache_lock:
        _weather_cache.clear()


def _as_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def is_weather_eligible(event: Event, *, now: datetime | None = None) -> tuple[bool, str]:
    """Pure function checking whether an event qualifies for an Open-Meteo forecast."""
    if not event.is_outdoor:
        return False, "Not eligible: weather forecast is only available for outdoor events"
    if event.latitude is None or event.longitude is None:
        return False, "Not eligible: event has no geographic coordinates"

    current = _as_utc(now) if now is not None else datetime.now(timezone.utc)
    starts = _as_utc(event.starts_at)

    if starts < current:
        return False, "Not eligible: event has already started"
    if starts > current + timedelta(days=FORECAST_WINDOW_DAYS):
        return (
            False,
            f"Not eligible: weather forecast is only available within {FORECAST_WINDOW_DAYS} days",
        )
    return True, "Eligible for weather forecast"


def _describe_wmo_code(code: int | None) -> str:
    if code is None:
        return "Unknown"
    return _WMO_CONDITIONS.get(code, "Variable conditions")


def _get_cached(key: tuple[float, float, str]) -> WeatherForecast | None:
    now_mono = time.monotonic()
    with _cache_lock:
        entry = _weather_cache.get(key)
        if entry is None:
            return None
        expires_at, forecast = entry
        if expires_at <= now_mono:
            _weather_cache.pop(key, None)
            return None
        return forecast


def _set_cached(key: tuple[float, float, str], forecast: WeatherForecast, ttl_seconds: int) -> None:
    if ttl_seconds <= 0:
        return
    with _cache_lock:
        _weather_cache[key] = (time.monotonic() + ttl_seconds, forecast)


def fetch_event_weather(
    event: Event,
    *,
    now: datetime | None = None,
    http_client: httpx.Client | None = None,
) -> WeatherResponse:
    """Return a cached or freshly fetched Open-Meteo forecast, failing gracefully on errors."""
    eligible, reason = is_weather_eligible(event, now=now)
    if not eligible:
        return WeatherResponse(eligible=False, available=False, message=reason)

    assert event.latitude is not None and event.longitude is not None
    target_date = _as_utc(event.starts_at).date().isoformat()
    cache_key = (round(event.latitude, 4), round(event.longitude, 4), target_date)

    cached_forecast = _get_cached(cache_key)
    if cached_forecast is not None:
        return WeatherResponse(
            eligible=True,
            available=True,
            cached=True,
            message="Weather forecast loaded from cache",
            forecast=cached_forecast,
        )

    settings = get_settings()
    params = {
        "latitude": event.latitude,
        "longitude": event.longitude,
        "daily": (
            "weather_code,temperature_2m_max,temperature_2m_min,"
            "precipitation_probability_max,wind_speed_10m_max"
        ),
        "timezone": "UTC",
        "start_date": target_date,
        "end_date": target_date,
    }

    try:
        if http_client is not None:
            response = http_client.get(
                OPEN_METEO_URL, params=params, timeout=settings.weather_timeout_seconds
            )
        else:
            with httpx.Client(timeout=settings.weather_timeout_seconds) as client:
                response = client.get(OPEN_METEO_URL, params=params)
        response.raise_for_status()
        data = response.json()
        daily = data["daily"]
        weather_code_raw = daily.get("weather_code", [None])[0]
        precip_raw = daily.get("precipitation_probability_max", [None])[0]
        wind_raw = daily.get("wind_speed_10m_max", [None])[0]

        forecast = WeatherForecast(
            date=str(daily["time"][0]),
            temperature_max_c=float(daily["temperature_2m_max"][0]),
            temperature_min_c=float(daily["temperature_2m_min"][0]),
            precipitation_probability_pct=int(precip_raw) if precip_raw is not None else None,
            wind_speed_max_kmh=float(wind_raw) if wind_raw is not None else None,
            weather_code=int(weather_code_raw) if weather_code_raw is not None else None,
            condition=_describe_wmo_code(
                int(weather_code_raw) if weather_code_raw is not None else None
            ),
        )
    except (httpx.TimeoutException, httpx.HTTPError, KeyError, IndexError, TypeError, ValueError):
        return WeatherResponse(
            eligible=True,
            available=False,
            message="Weather forecast unavailable",
        )

    _set_cached(cache_key, forecast, settings.weather_cache_ttl_seconds)
    return WeatherResponse(
        eligible=True,
        available=True,
        cached=False,
        message="Weather forecast available",
        forecast=forecast,
    )
