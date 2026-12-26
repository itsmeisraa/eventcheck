# EventCheck — Sequence Diagram: Outdoor Weather Forecast (Eligibility, Cache, Fallback)

Mirrors `backend/app/services/weather_service.py:fetch_event_weather` behind
`GET /events/{id}/weather` (`backend/app/routes/weather.py`). Public endpoint:
no authentication. The event page renders normally whatever the outcome.

```mermaid
sequenceDiagram
  autonumber
  actor Visitor
  participant UI as EventDetailsPage (React)
  participant API as GET /events/id/weather
  participant Wx as weather_service
  participant Cache as In-memory cache (lock)
  participant OM as Open-Meteo API

  Visitor->>UI: Open an event page
  UI->>API: GET /events/id/weather (no auth)
  API->>API: Load event (404 if missing)
  API->>Wx: fetch_event_weather(event)
  Wx->>Wx: is_weather_eligible: outdoor, has coordinates, starts within 7 days and not past

  alt Not eligible (indoor, no coordinates, past, or beyond 7 days)
    Wx-->>API: eligible=false, available=false, reason message
    API-->>UI: 200 WeatherResponse (no HTTP call made)
  else Eligible
    Wx->>Cache: Look up key (rounded lat, rounded lon, start date)
    alt Cache hit and not expired
      Cache-->>Wx: cached forecast
      Wx-->>API: eligible=true, available=true, cached=true
    else Cache miss or expired
      Wx->>OM: GET daily forecast for the event date (4 s timeout)
      alt Upstream success
        OM-->>Wx: daily weather_code, min/max temp, precipitation, wind
        Wx->>Cache: Store forecast with 600 s TTL (thread-safe)
        Wx-->>API: eligible=true, available=true, cached=false
      else Timeout, HTTP error, or malformed payload
        OM-->>Wx: error
        Wx-->>API: eligible=true, available=false, "Weather forecast unavailable"
      end
    end
  end
  API-->>UI: 200 WeatherResponse
  UI-->>Visitor: Forecast card, or a quiet unavailable state — booking unaffected
```

Design points (ADR §2 in [../ADR.md](../ADR.md)):

- Eligibility is a pure function (`is_weather_eligible`), unit-tested without
  any network (`backend/tests/test_weather_unit.py`).
- The cache is process-local and thread-safe (`threading.Lock`): correct and
  simple for the single-instance free deployment, lost on restart.
- Failure is a normal 200 response with `available=false`, never an exception
  reaching the ticketing flow.
