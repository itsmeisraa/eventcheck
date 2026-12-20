# ClubFund / EventCheck Backend

## Current state

This repository currently contains the **backend only**. The `frontend/` folder has been deleted, and this Git repository has no commits, so the deleted frontend cannot be restored from Git history here.

The API is a FastAPI service for ESTIN university clubs: ByteCraft, Nexus, SOAI, LDC, and ORIGO. Events are free; students reserve seats but never pay. Clubs track spending and budgets in **DZD**.

## What is implemented

- JWT authentication and RBAC: `PARTICIPANT`, `ORGANIZER`, `ADMIN`.
- Clubs, events, ticket categories, and atomic quota-limited reservations.
- HMAC-SHA256 signed QR tickets and organizer check-in scanning.
- Optional Open-Meteo weather forecasts for eligible outdoor events.
- Event budgets, expenses, and finance/attendance insights.
- Decimal-only financial math; monetary values are serialized as exact strings, never floats.
- PostgreSQL schema managed by Alembic; pytest suite uses a separate PostgreSQL test database.

## Backend layout

```text
backend/
  app/
    core/       config, database engine, security, permissions/RBAC
    models/     SQLAlchemy tables and enums
    routes/     FastAPI routers
    schemas/    Pydantic request/response models
    services/   business logic: auth, events, reservations, scan, weather, finance, insights
    main.py     FastAPI app and router registration
  alembic/      migration environment and revision 0001_initial_schema
  tests/        unit tests and PostgreSQL integration tests
```

## Setup

Work from `backend/`.

```powershell
cd C:\programming\eventchecker\backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
copy .env.example .env
```

Create two PostgreSQL databases, for example `clubfund` and `clubfund_test`, then edit `backend/.env`:

- `DATABASE_URL` → development database.
- `TEST_DATABASE_URL` → separate test database; never equal to `DATABASE_URL`.
- `JWT_SECRET_KEY` → strong random secret.
- `QR_HMAC_SECRET` → strong random secret, backend-only.
- `CORS_ORIGINS` → include the frontend origin when a frontend is rebuilt.

Generate secrets with:

```powershell
.\.venv\Scripts\python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Apply migrations:

```powershell
.\.venv\Scripts\python -m alembic upgrade head
```

Run the API:

```powershell
.\.venv\Scripts\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Open:

- `http://127.0.0.1:8000/docs` — Swagger UI. Use `POST /auth/token` in the Authorize dialog.
- `http://127.0.0.1:8000/health` — liveness and database readiness.

## Roles and permissions

| Role | Can do |
| --- | --- |
| `PARTICIPANT` | Browse events, reserve one seat per event, view own tickets. |
| `ORGANIZER` | Manage only their own club's events, categories, reservations, budgets, expenses, and QR check-ins. |
| `ADMIN` | Read-only across all clubs; cannot create, update, or delete club data. |

All real permission checks are enforced in the backend through dependencies in `app/core/permissions.py`. Any future frontend guards are UX only.

## API map

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public; creates a participant and returns a JWT. |
| POST | `/auth/login` | Public; returns a JWT. |
| POST | `/auth/token` | Public; OAuth2 form endpoint for Swagger Authorize. |
| GET | `/auth/me` | Authenticated. |
| GET | `/clubs` | Public. |
| GET | `/events` | Public; supports `club_id`, `event_type`, `upcoming_only`, `q`. |
| GET | `/events/{event_id}` | Public. |
| POST | `/events` | Organizer. |
| POST | `/events/{event_id}/categories` | Organizer. |
| PATCH | `/events/{event_id}/categories/{category_id}` | Organizer. |
| POST | `/events/{event_id}/reservations` | Participant; atomic quota check. |
| GET | `/events/{event_id}/reservations` | Organizer. |
| GET | `/events/{event_id}/weather` | Public; optional weather forecast. |
| GET | `/me/tickets` | Authenticated. |
| GET | `/tickets/{ticket_id}` | Ticket owner, event organizer, or admin. |
| POST | `/scan/validate` | Organizer; HMAC and server-clock validation. |
| POST | `/events/{event_id}/expenses` | Organizer. |
| GET | `/events/{event_id}/expenses` | Organizer or admin. |
| PUT | `/events/{event_id}/budget` | Organizer. |
| GET | `/insights/club` | Organizer; own club only. |
| GET | `/insights/overview` | Admin; all clubs, read-only. |
| GET | `/insights/events/{event_id}` | Organizer or admin. |
| GET | `/health` | Public. |

Money fields such as `budget`, `spent`, `total_spent`, and `avg_cost_per_attendee` are DZD strings with two decimal places. Percent fields are also strings. Never parse them into floats for calculations; keep financial math in the backend with `Decimal`.

## Tests

Full integration tests require a real, isolated PostgreSQL database via `TEST_DATABASE_URL`. SQLite is intentionally rejected because reservation concurrency tests depend on PostgreSQL constraints.

```powershell
cd C:\programming\eventchecker\backend
.\.venv\Scripts\python -m pytest -q
```

Useful unit-only checks:

```powershell
.\.venv\Scripts\python -m pytest tests/test_insights_unit.py tests/test_qr_unit.py tests/test_weather_unit.py --noconftest -q
```

## What to do next

1. Create `backend/.env`, create the two PostgreSQL databases, and run `alembic upgrade head`.
2. Start the API and verify `/health` and `/docs`.
3. Create users: `POST /auth/register` creates participants. There is no production seed script for organizers/admins; the only seed fixture is in `tests/conftest.py`.
4. Keep `JWT_SECRET_KEY` and `QR_HMAC_SECRET` server-side only.
5. If the app UI is still needed, rebuild the React/Vite frontend from the phase 7B spec. Do not put backend secrets in it.
