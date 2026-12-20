"""Unit tests for Open-Meteo weather eligibility, caching, and graceful error fallback."""

from datetime import datetime, timedelta, timezone

import httpx
import pytest

from app.models import Event, EventType
from app.services import weather_service

FIXED_NOW = datetime(2026, 12, 20, 12, 0, 0, tzinfo=timezone.utc)


def _make_event(
    *,
    is_outdoor: bool = True,
    days_ahead: int = 2,
    latitude: float | None = 36.6634,
    longitude: float | None = 4.9125,
) -> Event:
    return Event(
        id=1,
        club_id=1,
        title="ESTIN Mountain Hike",
        description="Outdoor hike",
        event_type=EventType.HIKE,
        venue="Djurdjura",
        starts_at=FIXED_NOW + timedelta(days=days_ahead),
        is_outdoor=is_outdoor,
        latitude=latitude,
        longitude=longitude,
    )


def _sample_open_meteo_payload(date_str: str) -> dict:
    return {
        "daily": {
            "time": [date_str],
            "weather_code": [2],
            "temperature_2m_max": [18.4],
            "temperature_2m_min": [9.2],
            "precipitation_probability_max": [15],
            "wind_speed_10m_max": [14.6],
        }
    }


@pytest.fixture(autouse=True)
def _reset_cache() -> None:
    weather_service.clear_weather_cache()


def test_indoor_event_not_eligible_no_http_call() -> None:
    called = False

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal called
        called = True
        return httpx.Response(200, json={})

    event = _make_event(is_outdoor=False, days_ahead=2)
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        res = weather_service.fetch_event_weather(event, now=FIXED_NOW, http_client=client)

    assert not called
    assert res.eligible is False
    assert res.available is False
    assert "outdoor" in res.message.lower()


def test_event_beyond_7_days_not_eligible_no_http_call() -> None:
    called = False

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal called
        called = True
        return httpx.Response(200, json={})

    event = _make_event(is_outdoor=True, days_ahead=10)
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        res = weather_service.fetch_event_weather(event, now=FIXED_NOW, http_client=client)

    assert not called
    assert res.eligible is False
    assert res.available is False
    assert "7 days" in res.message.lower()


def test_missing_coords_and_past_event_not_eligible() -> None:
    no_coords = _make_event(latitude=None, longitude=None, days_ahead=2)
    eligible, msg = weather_service.is_weather_eligible(no_coords, now=FIXED_NOW)
    assert eligible is False and "coordinates" in msg.lower()

    past = _make_event(days_ahead=-1)
    eligible, msg = weather_service.is_weather_eligible(past, now=FIXED_NOW)
    assert eligible is False and "already started" in msg.lower()


def test_cache_hit_makes_single_external_call() -> None:
    call_count = 0
    event = _make_event(is_outdoor=True, days_ahead=3)
    target_date = event.starts_at.date().isoformat()

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal call_count
        call_count += 1
        return httpx.Response(200, json=_sample_open_meteo_payload(target_date))

    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        first = weather_service.fetch_event_weather(event, now=FIXED_NOW, http_client=client)
        second = weather_service.fetch_event_weather(event, now=FIXED_NOW, http_client=client)

    assert call_count == 1
    assert first.eligible is True and first.available is True and first.cached is False
    assert second.eligible is True and second.available is True and second.cached is True
    assert first.forecast == second.forecast
    assert first.forecast is not None
    assert first.forecast.condition == "Partly cloudy"
    assert first.forecast.temperature_max_c == 18.4


def test_timeout_returns_unavailable_fallback() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("Simulated Open-Meteo timeout", request=request)

    event = _make_event(is_outdoor=True, days_ahead=2)
    with httpx.Client(transport=httpx.MockTransport(handler)) as client:
        res = weather_service.fetch_event_weather(event, now=FIXED_NOW, http_client=client)

    assert res.eligible is True
    assert res.available is False
    assert res.forecast is None
    assert res.message == "Weather forecast unavailable"


def test_upstream_error_and_malformed_payload_return_fallback() -> None:
    event = _make_event(is_outdoor=True, days_ahead=2)

    def error_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(503, text="Service Unavailable")

    with httpx.Client(transport=httpx.MockTransport(error_handler)) as client:
        r1 = weather_service.fetch_event_weather(event, now=FIXED_NOW, http_client=client)
    assert r1.available is False and r1.message == "Weather forecast unavailable"

    def bad_json_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"unexpected": True})

    with httpx.Client(transport=httpx.MockTransport(bad_json_handler)) as client:
        r2 = weather_service.fetch_event_weather(event, now=FIXED_NOW, http_client=client)
    assert r2.available is False and r2.message == "Weather forecast unavailable"
