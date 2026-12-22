# EventCheck — Deployment Diagram: Production Topology

```plantuml
@startuml
title EventCheck — Deployment Diagram
left to right direction

node "User Device" as Device {
  component "Mobile / desktop browser" as Browser
}

node "Vercel" as FrontendHost {
  artifact "Static React + Vite SPA\n(VITE_API_BASE_URL baked at build time)" as SPA
}

node "Render Web Service" as BackendHost {
  component "FastAPI + Uvicorn\n(JWT, Argon2id, HMAC QR, Alembic)" as API
  component "In-memory TTL weather cache" as Cache
}

node "Neon" as DatabaseHost {
  database "PostgreSQL 16\npsycopg 3 (FOR UPDATE transactions)" as Postgres
}

node "Open-Meteo" as External {
  component "Forecast REST API\n(no API key)" as Weather
}

Browser --> SPA : HTTPS
SPA --> API : HTTPS REST + Bearer JWT
API --> Cache : process memory (600 s TTL)
API --> Postgres : TLS + psycopg3 (FOR UPDATE)
API --> Weather : HTTPS (4 s timeout, graceful fallback)
@enduml
```
