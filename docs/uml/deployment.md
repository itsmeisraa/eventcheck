# EventCheck — Deployment Diagram: Production Topology

Mermaid `flowchart` equivalent of the former PlantUML deployment diagram.
Free-tier managed services, no Dockerfile. Live URLs and variables are in
[../DEPLOYMENT.md](../DEPLOYMENT.md).

```mermaid
flowchart TB
  subgraph Device["User device"]
    Browser["Browser<br/>React 18 + Vite SPA<br/>JWT in local/session storage"]
  end

  subgraph Vercel["Vercel — frontend"]
    SPA["Static SPA build<br/>npm run build = tsc -b and vite build<br/>VITE_API_BASE_URL and VITE_USE_MOCK=false baked in<br/>vercel.json rewrites all paths to /index.html"]
  end

  subgraph Render["Render — backend web service"]
    API["FastAPI + Uvicorn<br/>routes, services, core<br/>build: pip install and alembic upgrade head<br/>start: uvicorn app.main:app on $PORT"]
    Cache["In-memory weather TTL cache<br/>thread-safe, 600 s default<br/>per-process, lost on restart"]
  end

  subgraph Neon["Neon — database"]
    Postgres[("PostgreSQL 16<br/>psycopg 3, TLS<br/>row-lock transactions")]
  end

  subgraph External["Open-Meteo — external API"]
    Weather["Forecast REST API<br/>no API key, 4 s timeout"]
  end

  subgraph GitHub["GitHub"]
    Repo["itsmeisraa/eventcheck"]
    CI["GitHub Actions CI<br/>Black, Ruff, pytest on PostgreSQL 16<br/>ESLint, Prettier, tsc and Vite build"]
  end

  Browser -->|"HTTPS loads SPA"| SPA
  SPA -->|"HTTPS REST + Bearer JWT"| API
  API --> Cache
  API -->|"TLS, unpooled connection"| Postgres
  API -->|"HTTPS on cache miss only"| Weather
  CI -->|"on push / PR: verify"| Repo
  Repo -.->|"Vercel and Render auto-deploy main"| SPA
  Repo -.->|"auto-deploy main"| API
```

Deployment notes:

- The backend refuses to start in production (`ENVIRONMENT=production`) if
  `JWT_SECRET_KEY` or `QR_HMAC_SECRET` is left at its development default, or
  if `CORS_ORIGINS` is empty or a wildcard (`backend/app/core/config.py`).
- Render free instances sleep; the first request can take ~30–50 s. The
  frontend `apiClient` flags requests slower than 2.5 s as a cold start and
  `ColdStartBanner` tells the user the API is waking up.
- Demo data is loaded once with `python backend/seed.py` (idempotent upserts).
