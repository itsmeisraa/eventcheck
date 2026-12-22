# EventTracker — ESTIN EventCheck

**EventTracker** is the **ESTIN EventCheck** application (ESTIN GL 2025/2026, Project 7) for ESTIN's 5 student clubs (**ByteCraft**, **Nexus**, **SOAI**, **LDC**, and **ORIGO**). All events — hackathons, CTFs, datathons, trips, hikes — are **100% free** for students. Alongside free ticket reservations and QR check-in, a simple **participation dashboard** counts events, participants, reservations, and check-ins per club, per event, and per ticket category.

---

## Team (3 Members)

| Member | Primary Focus |
|---|---|
| **Member 1** | Backend Core, Atomic Reservations & Concurrency, PostgreSQL Schema & Migrations |
| **Member 2** | QR HMAC-SHA256 Signing/Scanner, Open-Meteo Weather & Dashboard API |
| **Member 3** | React Frontend, CI/CD & Docs |

---

## Live Links

- **Frontend (Vercel):** https://eventcheck-rho.vercel.app
- **Backend API (Render):** https://eventcheck-backend-2cjb.onrender.com
- **Swagger / OpenAPI Docs:** https://eventcheck-backend-2cjb.onrender.com/docs
- **Health Check:** https://eventcheck-backend-2cjb.onrender.com/health

The backend runs on Render's free tier and sleeps after inactivity; the first request may take ~30–50 s (the frontend shows a cold-start banner while it wakes).

---

## Demo Accounts (from `backend/seed.py`)

Password for all demo accounts: **`EventTracker2026!`**

| Role | Email | Club |
|---|---|---|
| **Admin** (read-only across all clubs) | `admin@estin.dz` | — |
| **Organizer** | `bytecraft.officer@estin.dz` | ByteCraft |
| **Organizer** | `nexus.officer@estin.dz` | Nexus |
| **Organizer** | `soai.officer@estin.dz` | SOAI |
| **Organizer** | `ldc.officer@estin.dz` | LDC |
| **Organizer** | `origo.officer@estin.dz` | ORIGO |
| **Student (Participant)** | `student@estin.dz` | — |
| **Student (Participant)** | `sarah.toumi@estin.dz` | — |
| **Student (Participant)** | `walid.haddad@estin.dz` | — |
| **Student (Participant)** | `ines.meziane@estin.dz` | — |
| **Student (Participant)** | `karim.brahimi@estin.dz` | — |
| **Student (Participant)** | `nour.belkacem@estin.dz` | — |

`seed.py` creates the 5 clubs, 12 accounts, 5 events with ticket categories, and realistic tickets (some `VALID`, some `USED`, some events full) so the dashboards, scanner and duplicate-scan rejection can be demonstrated immediately.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, `framer-motion`, `gsap` + `ScrollTrigger`, `lenis`, `three`, `matter-js`, `recharts`, `qrcode.react`, `html5-qrcode`, `html-to-image`, `canvas-confetti`, `lucide-react`
- **Backend:** Python 3.12+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, `pwdlib[argon2]`, `PyJWT`, `httpx`
- **Database:** PostgreSQL 16 (Neon free tier)
- **Quality & CI:** `pytest`, `black`, `ruff`, `eslint`, `prettier`, GitHub Actions

---

## Local Setup

### 1. Backend (FastAPI + PostgreSQL + Alembic)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET_KEY, and QR_HMAC_SECRET

alembic upgrade head
python seed.py
uvicorn app.main:app --reload --port 8000
```

API docs are available at `http://localhost:8000/docs` and the health check at `http://localhost:8000/health`.

### 2. Frontend (React + Vite + Tailwind)

```bash
cd frontend
cp .env.example .env.local   # set VITE_API_BASE_URL=http://localhost:8000
npm install
npm run dev
```

Open `http://localhost:5173`. Production build check: `npm run build` (runs `tsc -b && vite build`).

> The frontend is a standalone npm project (`frontend/package.json` + `frontend/package-lock.json`) and declares all of its own dependencies (including `gsap`, `three`, and `matter-js`), so hosts that build from the `frontend` directory resolve everything without the repository root.

### 3. Running Tests (Real PostgreSQL Required)

```bash
cd backend
# Pure unit tests (QR HMAC, weather eligibility/cache, dashboard aggregation helpers)
pytest tests/test_qr_unit.py tests/test_weather_unit.py tests/test_dashboard_unit.py -v --noconftest

# Full suite including PostgreSQL integration & concurrency tests
export TEST_DATABASE_URL="postgresql+psycopg://eventtracker:eventtracker@localhost:5432/eventtracker_test"
pytest -v
```

---

# Frontend — What Is Built

The React SPA is a role-aware application with a branded public site and separate participant, organizer, and admin experiences. It uses React Router with protected routes, an auth context that persists the JWT, and a shared API client that surfaces backend error codes (`ALREADY_USED`, `WRONG_EVENT`, `WRONG_CLUB`, `TICKET_NOT_FOUND`, …) to the UI.

| Route | Page | Access | What it does |
|---|---|---|---|
| `/` | `LandingPage` | public | Editorial landing with splash experience, club showcase, live counters, "how it works" and scan-to-join sections; GSAP/ScrollTrigger, Lenis smooth scrolling, Framer Motion transitions, 3D lanyard badge and interactive drag components |
| `/events` | `EventsListPage` | public | Event catalogue with search, type/club filters, animated cards and event rows |
| `/events/:id` | `EventDetailsPage` | public (reserve requires participant) | Event detail, ticket categories with remaining quotas, reserve action, weather forecast for outdoor events, QR pass |
| `/clubs` | `ClubsPage` | public | The 5 ESTIN clubs with branding, seat-share meter and quick launcher |
| `/clubs/:slug` | `ClubDetailPage` | public | Club profile with 3D badge, upcoming events and club info |
| `/login`, `/register` | `LoginPage`, `RegisterPage` | public | Email/password auth; registration creates a `PARTICIPANT` |
| `/tickets` | `MyTicketsPage` | participant | "My Event Passes": QR tickets with `VALID`/`USED` state, ticket detail and pass effects |
| `/organizer` | `OrganizerDashboardPage` | organizer | Create events, add ticket categories, edit category name/quota, links to per-event analytics and scanner |
| `/scanner` | `ScannerPage` | organizer | Camera QR scanning via `html5-qrcode` plus manual token entry; plays feedback sounds, shows check-in result, handles duplicate/foreign-ticket errors, keeps scan history |
| `/dashboard` | `DashboardPage` | organizer / admin | Participation dashboard with Recharts KPIs and breakdowns: admin sees all clubs, organizer sees only their club and its events |
| `/admin/clubs` | `AdminClubsPage` | admin | Read-only overview of all clubs |

Global UI includes `ErrorBoundary` (no white-screen crashes), toast notifications, cold-start banner for the sleeping Render backend, theme toggle, sound toggle, and responsive layouts.

Frontend source layout:

```
frontend/
├── src/
│   ├── main.tsx / App.tsx      # Providers, routing, page transitions
│   ├── pages/                  # 12 route pages (see table above)
│   ├── components/             # Layout, guards, cards, tickets, charts, landing & effects
│   ├── context/                # AuthContext, ThemeContext
│   ├── services/               # API client + auth/events/scan/dashboard wrappers
│   ├── types/                  # API TypeScript types
│   ├── content/, theme/, utils/ # Club content, colors/logos, role helpers, pass art
│   └── index.css
├── public/                     # Branding, splash images, audio, club art
├── .env.production             # Production VITE_API_BASE_URL (Render backend)
├── vercel.json                 # SPA rewrite: all paths → /index.html
└── package.json / package-lock.json
```

---

# Backend — How It Is Built

The backend is a **FastAPI** application written in **Python 3.12+** with a **SQLAlchemy 2.0** ORM on top of **PostgreSQL 16**, validated by **Pydantic v2**. It follows a **clean 5-layer architecture** and runs synchronously (no async engine) under **Uvicorn** on port `8000`.

## 1. Folder structure

```
backend/
├── app/
│   ├── main.py              # App factory, CORS, /health, router registration
│   ├── core/                # Cross-cutting infrastructure
│   │   ├── config.py        # Settings loaded from .env (pydantic-settings)
│   │   ├── database.py      # Engine, Base, get_db() session dependency
│   │   ├── security.py      # Argon2id hashing + HS256 JWT encode/decode
│   │   └── permissions.py   # JWT dependency, RBAC, ownership guards
│   ├── models/              # SQLAlchemy 2.0 tables + enums (DB layer)
│   ├── schemas/             # Pydantic v2 request/response DTOs (API layer)
│   ├── routes/              # Thin HTTP layer (endpoints only)
│   └── services/            # Business logic + transaction boundaries
├── alembic/                 # DB migrations (0001_initial_schema.py)
├── tests/                   # pytest: unit + PostgreSQL integration tests
├── alembic.ini
├── pyproject.toml           # Black + Ruff configuration
├── pytest.ini
├── requirements.txt / requirements-dev.txt
├── seed.py                  # Idempotent demo data loader
└── .env.example
```

## 2. Request lifecycle (the 5 layers)

```
HTTP request
   ↓
routes/    → validate body/query with Pydantic, check auth via dependencies, delegate
   ↓
services/  → business rules, RBAC/ownership checks, DB transactions (FOR UPDATE)
   ↓
models/    → SQLAlchemy ORM reads/writes
   ↓
schemas/   → serialize the result back to JSON (plain integer counts)
   ↓
core/      → config, DB session, hashing/JWT and RBAC helpers used by every layer
```

- **`app/main.py`** creates the `FastAPI` app (`title="EventTracker API"`), installs `CORSMiddleware` (origins from `CORS_ORIGINS`, credentials allowed), exposes `GET /health` (runs `SELECT 1`), and mounts all routers. Swagger UI is at `/docs`, ReDoc at `/redoc`.
- **`routes/`** stay intentionally thin: no business rules live here. Each endpoint declares its response model, its auth dependency, and calls a service function.
- **`services/`** hold all logic: `auth_service`, `event_service`, `reservation_service`, `qr_service`, `scan_service`, `weather_service`, and `dashboard_service`. There is no separate repository/DAO layer — services use a SQLAlchemy `Session` directly.
- **`models/`** define the 5 tables and their enums. The `__init__.py` re-exports everything so Alembic sees the complete metadata.
- **`schemas/`** use `ConfigDict(from_attributes=True)`, validators (e.g. future `starts_at`, matching lat/lon pair), and integer count fields. Every count and aggregation returned by the API is a **plain integer** — `events`, `participants`, `reservations`, `checkins`, `remaining_quota`.

`GET /health` returns `{"status": "ok", "service": "eventtracker-api", "database": "connected"}` — used by Render and the frontend cold-start banner.

## 3. Database design — 5 tables

| Table | Purpose | Key constraints |
|---|---|---|
| `clubs` | The 5 ESTIN clubs | unique `name`/`slug`, `color` validated as `#RRGGBB` |
| `users` | Accounts with role `PARTICIPANT`/`ORGANIZER`/`ADMIN` | unique email; CHECK enforces that only ORGANIZERs have a `club_id` |
| `events` | Hackathons, CTFs, datathons, trips, hikes | FK to club/creator; type + start indexes; lat/lon range checks; composite index `(club_id, starts_at)` |
| `ticket_categories` | Per-event free ticket quotas | unique `(event_id, name)`; CHECK `0 <= reserved_count <= quota` |
| `tickets` | One free ticket per student per event | unique `(participant_id, event_id)`; unique `token_id`; status `VALID`/`USED` with `used_at`/`scanned_by`; composite FK to category |

- **Enums** (`UserRole`, `EventType`, `TicketStatus`) are `StrEnum`s stored as `VARCHAR` + CHECK constraints (`native_enum=False`), so they work identically on SQLite and PostgreSQL.
- **Engine** uses `pool_pre_ping=True`; SQLite (local fallback) adds `check_same_thread=False`. `get_db()` yields one `Session` per request (`autoflush=False`, `expire_on_commit=False`) and always closes it.
- **Migrations:** a single Alembic revision, `0001_initial_schema.py`, creates the whole schema (tables, indexes, CHECKs, FKs). Apply with `alembic upgrade head`. `env.py` injects the normalized `DATABASE_URL` and uses batch rendering for SQLite.
- **Seed:** `python seed.py` is idempotent (skips if a club exists) and loads 5 clubs, demo accounts, events with categories, and realistic tickets/scan states. Demo password: `EventTracker2026!`.

## 4. Authentication, authorization & security

- **Passwords:** Argon2id via `pwdlib[argon2]` (`hash_password` / `verify_password`) — never stored in plain text.
- **JWT:** HS256 signed with `JWT_SECRET_KEY`; payload `{sub, role, club_id, type, iat, exp}`, TTL `ACCESS_TOKEN_EXPIRE_MINUTES` (default 60). `get_current_user()` decodes it, loads the user with its club, and returns **401** on missing/invalid/expired tokens.
- **`/auth/token`** is a hidden OAuth2-password form endpoint used only by Swagger's "Authorize" button (`username` = email). Registration always creates a `PARTICIPANT`, so it cannot escalate privileges.
- **RBAC:** `require_organizer`, `require_admin`, `require_organizer_or_admin` dependencies protect routes; `assert_club_ownership` / `assert_event_owner` run *inside services* so authorization is enforced at the business layer too. Admins are read-only across clubs; participants cannot create events or scan. Dashboard endpoints are scoped: admin sees all clubs, an organizer sees only their own club and its events, and per-event data is restricted to the owning organizer or an admin.
- **QR tickets:** `qr_service` builds a deterministic `<base64url(payload)>.<base64url(HMAC-SHA256)>` token from `{ticket_id, event_id, jti, issued_at, version}` signed with the backend-only `QR_HMAC_SECRET`. Verification uses constant-time `hmac.compare_digest` and distinguishes `MALFORMED_TOKEN`, `INVALID_SIGNATURE`, and `UNSUPPORTED_VERSION`. The token payload is **never trusted for authorization** — the scanner re-reads the ticket/event from the DB.

## 5. Concurrency & weather (the interesting parts)

- **Atomic reservations:** the service locks the `ticket_categories` row with `SELECT ... FOR UPDATE`, rejects duplicates and over-quota requests, then inserts the ticket and increments `reserved_count` in one transaction. `IntegrityError` maps to HTTP 409. Quota edits are also locked and cannot be lowered below `reserved_count`. Verified by a 10-thread race test: exactly 1 success for the last seat, 9 conflicts, no 500s.
- **QR check-in:** `/scan/validate` verifies the HMAC, checks the scanner organizes the event's club (`403 WRONG_CLUB`, `409 WRONG_EVENT` for a mismatched event), then performs `UPDATE tickets SET status='USED', used_at=now(), scanned_by=:id WHERE id=:id AND status='VALID' RETURNING used_at`. A second scan returns `409 ALREADY_USED` with the original server timestamp. Verified by a 2-thread race test.
- **Participation dashboard:** `dashboard_service` computes all counters with SQL `GROUP BY` queries and `COUNT(DISTINCT ...)` over the 5 tables — no N+1 loads. Totals and per-club/per-event/per-category counts are returned as plain integers.
- **Weather:** `GET /events/{id}/weather` only queries Open-Meteo for **future outdoor events with coordinates**. It uses `httpx` with a 4 s timeout, a thread-safe in-memory TTL cache (default 600 s), and graceful fallback (`eligible`/`available`/`cached` flags) when the upstream fails. No API key is needed.

## 6. Configuration (`.env`)

Copy `.env.example` to `.env` and set:

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (normalized to `postgresql+psycopg://`) |
| `TEST_DATABASE_URL` | Separate database for pytest (SQLite/test DB reuse is refused) |
| `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | Token signing and lifetime |
| `QR_HMAC_SECRET` | Secret for signing QR tickets — backend only, never exposed to the frontend |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `WEATHER_TIMEOUT_SECONDS`, `WEATHER_CACHE_TTL_SECONDS` | Open-Meteo timeout and cache lifetime |
| `ENVIRONMENT`, `LOG_LEVEL` | Deployment metadata |

`app/core/config.py` loads these with `pydantic-settings` (`env_file=".env"`, case-insensitive) and caches the result with `lru_cache`. With `ENVIRONMENT=production`, startup fails if `JWT_SECRET_KEY` or `QR_HMAC_SECRET` still holds a development default, or if `CORS_ORIGINS` is empty/wildcard. Never commit real secrets — the checked-in values are placeholders.

## 7. API endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Liveness + DB check |
| `POST` | `/auth/register` | — | Register a participant, returns JWT (201) |
| `POST` | `/auth/login` | — | Email/password login, returns JWT |
| `POST` | `/auth/token` | form | Hidden OAuth2 form for Swagger Authorize |
| `GET` | `/auth/me` | user | Current user profile |
| `GET` | `/clubs` | — | List clubs |
| `GET` | `/events` | — | List/filter events (`club_id`, `event_type`, `upcoming_only`, `q`) |
| `GET` | `/events/{id}` | — | Event detail with categories and remaining quotas |
| `POST` | `/events` | organizer | Create an event |
| `POST` | `/events/{id}/categories` | organizer | Add a ticket category/quota |
| `PATCH` | `/events/{id}/categories/{cid}` | organizer | Rename / change quota |
| `POST` | `/events/{id}/reservations` | participant | Reserve 1 free ticket (atomic) |
| `GET` | `/events/{id}/reservations` | owner | Attendee list for an event |
| `GET` | `/events/{id}/weather` | — | Forecast for eligible outdoor events |
| `GET` | `/me/tickets` | user | My QR tickets |
| `GET` | `/tickets/{id}` | owner/organizer | Ticket detail (no token leak to others) |
| `POST` | `/scan/validate` | organizer | Verify HMAC + atomic check-in |
| `GET` | `/dashboard/admin` | admin | All-clubs totals + per-club event/participant/reservation/check-in counts |
| `GET` | `/dashboard/club` | organizer | Own club totals + per-event reservations, check-ins, remaining quota |
| `GET` | `/dashboard/events/{event_id}` | owner/admin | Per-event totals + per-category quota, reserved and remaining counts |

Every counter in the dashboard responses is a plain integer (for example `{"events": 3, "participants": 42, "reservations": 58, "checkins": 31}`).

## 8. Testing & quality

- **Unit tests** (`test_qr_unit.py`, `test_weather_unit.py`, `test_dashboard_unit.py`) are pure — no database needed; weather uses `httpx.MockTransport` and dashboard helpers are tested against plain integers.
- **Integration tests** (`test_reservations_pg.py`, `test_scan_pg.py`, `test_dashboard_pg.py`) hit a **real PostgreSQL** test DB, run migrations, truncate between tests, and cover RBAC plus race conditions and dashboard aggregations.
- **Formatting/linting:** `black --check app tests` and `ruff check app tests` (line length 100, rules E/F/I/B/UP) run in CI on every push via `.github/workflows/ci.yml`, alongside `pytest`, `eslint`, `prettier`, and `npm run build`.

## 9. Deployment

There is **no Docker file** — deployment uses managed free-tier services: **Vercel** (frontend) → **Render** (FastAPI backend) → **Neon** (PostgreSQL 16).

Live environment:

| Service | URL / setting |
|---|---|
| Frontend | https://eventcheck-rho.vercel.app (project root directory: `frontend`) |
| Backend | https://eventcheck-backend-2cjb.onrender.com (project root directory: `backend`) |
| Database | Neon PostgreSQL, schema applied with `alembic upgrade head` and seeded with `python seed.py` |

**Render (backend) settings**

- Build command: `pip install -r requirements.txt && alembic upgrade head`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon **unpooled** connection string (prefer direct host over the `-pooler` host with `psycopg` 3) |
| `JWT_SECRET_KEY` | strong random secret (startup fails in production if left as the development default) |
| `QR_HMAC_SECRET` | separate strong random secret — backend only |
| `CORS_ORIGINS` | `https://eventcheck-rho.vercel.app,http://localhost:5173,http://127.0.0.1:5173` (exact origins, comma-separated, no trailing slash or quotes) |
| `ENVIRONMENT` | `production` |
| `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `LOG_LEVEL` | optional (`HS256`, `60`, `INFO` by default) |

**Vercel (frontend) settings**

- Root directory: `frontend`
- Build command: `npm run build` · Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL=https://eventcheck-backend-2cjb.onrender.com` — Vite bakes it in at build time, so **redeploy after changing it**
- `frontend/vercel.json` rewrites every path to `/index.html` so client-side routes (`/events`, `/login`, `/tickets`, …) work on refresh and deep links
- All frontend packages are declared in `frontend/package.json` (with `frontend/package-lock.json`) so the `frontend` directory builds standalone on Vercel

Render's free instances sleep after inactivity, so the frontend shows a cold-start banner while the API wakes. Note that a CORS preflight fails (HTTP 400 with no `access-control-allow-origin`) whenever the deployed `CORS_ORIGINS` does not contain the exact frontend origin. See `docs/DEPLOYMENT.md` for the longer checklist.
