# Deployment Diagram — EventTracker Production Topology

```plantuml
@startuml
title EventTracker — Deployment Diagram
left to right direction

node "User Device" as Device {
  component "Mobile / desktop browser" as Browser
}

node "Vercel / Cloudflare Pages" as FrontendHost {
  artifact "Static React + Vite bundle\n(VITE_API_BASE_URL only)" as SPA
}

node "Render Web Service" as BackendHost {
  component "FastAPI + Uvicorn\n(JWT, HMAC QR, Alembic)" as API
  component "In-memory TTL weather cache" as Cache
}

node "Neon / Supabase" as DatabaseHost {
  database "PostgreSQL 16\neventtracker" as Postgres
}

node "Open-Meteo" as External {
  component "Forecast REST API\n(no API key)" as Weather
}

Browser --> SPA : HTTPS
SPA --> API : HTTPS REST + Bearer JWT
API --> Cache : local process memory
API --> Postgres : TLS + psycopg3 (FOR UPDATE)
API --> Weather : HTTPS (4s timeout)
@enduml
```
