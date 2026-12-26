# EventCheck — ESTIN Club Event Platform

[![EventCheck CI](https://github.com/itsmeisraa/eventcheck/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/itsmeisraa/eventcheck/actions/workflows/ci.yml)
[![Live Frontend](https://img.shields.io/badge/frontend-Vercel-black?logo=vercel)](https://eventcheck-rho.vercel.app)
[![Backend](https://img.shields.io/badge/backend-Render-46E3B7?logo=render)](https://eventcheck-backend-2cjb.onrender.com/health)
[![API Docs](https://img.shields.io/badge/API-Swagger-85EA2D?logo=swagger)](https://eventcheck-backend-2cjb.onrender.com/docs)

**EventCheck** is the student-club event platform for **ESTIN** (ESTIN GL 2025/2026, Project 7). It serves the six official ESTIN clubs — **ByteCraft**, **Nexus**, **SOAI**, **LDC**, **ORIGO** and **RASA** — with free student events (hackathons, CTFs, datathons, cultural nights, trips and hikes), quota-limited ticket reservations, HMAC-signed QR passes for door check-in, Open-Meteo weather forecasts for outdoor events, and a participation dashboard counting events, participants, reservations and check-ins per club, event and ticket category.

---

## Team (3 Members)

| Member | Primary Focus |
|---|---|
| **Member 1** | Backend Core, PostgreSQL Schema & Alembic, Atomic Reservations, Auth/RBAC, CI & Backend Tests |
| **Member 2** | HMAC-SHA256 QR Signing & Atomic Check-In, Open-Meteo Weather, Participation Dashboard API, ADR/API Docs |
| **Member 3** | React Frontend & Visual Design, Scanner UX, Deployment (Vercel/Render/Neon), Sprint & Kanban Docs |

---

## Live Deployment

| Service | URL |
|---|---|
| **Frontend (Vercel)** | https://eventcheck-rho.vercel.app |
| **Backend API (Render)** | https://eventcheck-backend-2cjb.onrender.com |
| **Swagger UI** | https://eventcheck-backend-2cjb.onrender.com/docs |
| **ReDoc** | https://eventcheck-backend-2cjb.onrender.com/redoc |
| **Health Check** | https://eventcheck-backend-2cjb.onrender.com/health |
| **Project Guide** | [EventCheck_Project_Guide.pdf](EventCheck_Project_Guide.pdf) |

The backend uses Render's free tier and sleeps after inactivity. The first request can take ~30–50 s; the frontend displays a cold-start banner while the API wakes up.

---

## Features

### Everyone (including guests, no account needed)
- Browse the events list (filter by club, type and search query; list / grid / calendar views) and the six club showcase pages (`/clubs`, `/clubs/:slug`) with real club photos, teams and socials from `frontend/src/content/clubs.js` blended with live API event counts.

### Participant
- Register and sign in with JWT authentication (registration always creates a `PARTICIPANT` account).
- Browse and filter events by club, type and search query; switch between list, grid and calendar views.
- Open an event to see its ticket categories, quotas and remaining seats.
- Reserve **one free ticket per event** in an atomic transaction (zero overbooking, no duplicate ticket).
- View outdoor weather forecasts for events starting within 7 days (Open-Meteo, no API key).
- Open **My Tickets** to display a pass with its signed QR code, status (`VALID` / `USED`), add-to-calendar, image download and share actions.

### Organizer (Club Officer)
- Sign in with a seeded organizer account scoped to one club.
- Create events and add ticket categories with quotas.
- Rename categories and adjust quotas (never below the number already reserved).
- View the attendee list for their own events.
- Use the mobile-friendly **Door Scanner**: camera QR scanning or manual token entry, event filter, clear accepted/duplicate/foreign-ticket feedback, and a recent-scan history.
- View the participation dashboard for their own club and its events.

### Admin (Read-only)
- View the all-clubs participation overview: events, unique participants, reservations and check-ins per club.
- Open per-event participation breakdowns by ticket category.
- No admin mutation of clubs, events or tickets; admins cannot scan tickets.

### Engineering Highlights
- **Zero overbooking:** `SELECT ... FOR UPDATE` on the category row, transactional `reserved_count` increment, DB `CHECK (0 <= reserved_count <= quota)` and `UNIQUE (participant_id, event_id)`. `IntegrityError` is mapped to HTTP 409.
- **Anti-fraud QR:** deterministic `payload.signature` HMAC-SHA256 token signed with the backend-only `QR_HMAC_SECRET`; constant-time verification; the scanner never trusts token payload fields for authorization.
- **Atomic check-in:** `UPDATE tickets SET status='USED', used_at=now(), scanned_by=:id WHERE id=:id AND status='VALID'`; a second scan returns `409 ALREADY_USED` with the original server timestamp.
- **Graceful weather:** eligibility gate (outdoor + coordinates + start within 7 days), 4 s timeout, thread-safe in-memory TTL cache (600 s default), non-failing fallback.
- **N+1-free dashboard:** SQL `GROUP BY` / `COUNT(DISTINCT ...)` aggregation returning plain-integer counts.
- **Real database tests:** integration and concurrency tests run against PostgreSQL 16, not SQLite, so row locking is actually exercised.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, `framer-motion`, `gsap` + `ScrollTrigger`, `lenis`, `three`, `matter-js`, `recharts`, `qrcode.react`, `html5-qrcode`, `html-to-image`, `canvas-confetti`, `lucide-react`
- **Backend:** Python 3.12+ (3.12 in CI), FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, `pwdlib[argon2]`, `PyJWT`, `httpx`, `psycopg` 3
- **Database:** PostgreSQL 16 (Neon in production, local PostgreSQL for development/tests)
- **CI/CD:** GitHub Actions — Black, Ruff, pytest on PostgreSQL 16, ESLint, Prettier, TypeScript + Vite build

---

## Repository Structure

```text
eventchecker/
├── .github/workflows/ci.yml       # Backend + frontend CI on push/PR
├── backend/                       # The only backend (FastAPI)
│   ├── app/
│   │   ├── core/                  # config, database, security (Argon2id/JWT), permissions/RBAC
│   │   ├── models/                # Club, User, Event, TicketCategory, Ticket, enums
│   │   ├── schemas/               # Pydantic request/response models
│   │   ├── routes/                # Thin FastAPI routers
│   │   └── services/              # Business logic and transaction boundaries
│   ├── alembic/                   # Migration environment + 0001_initial_schema.py
│   ├── tests/                     # 20 unit + 19 PostgreSQL integration/concurrency tests
│   ├── seed.py                    # Idempotent demo data loader
│   ├── requirements.txt / requirements-dev.txt
│   ├── pyproject.toml / pytest.ini / alembic.ini
│   └── .env.example
├── frontend/                      # Standalone npm/Vite SPA
│   ├── src/
│   │   ├── pages/                 # 12 routed pages + catch-all redirect to /
│   │   ├── components/            # Layout, guards, cards, ticket pass, charts/, landing/, effects
│   │   ├── context/               # AuthContext, ThemeContext
│   │   ├── services/              # apiClient + api.js mock/live facade + typed wrappers (events/dashboard/scan/auth) + mock/
│   │   ├── content/clubs.js       # Club showcase content: taglines, teams, galleries, socials
│   │   ├── theme/ utils/ types/   # Colors, calendar/pass helpers, API types (i18n/ is unused legacy)
│   │   └── App.tsx / main.tsx / index.css
│   ├── public/                    # Branding, club photos (assets/clubs/), splash art, audio/
│   ├── vercel.json                # SPA rewrites → /index.html
│   ├── .env.example / .env.production
│   └── package.json / package-lock.json
├── docs/
│   ├── ADR.md                     # Architecture Decision Record
│   ├── DEPLOYMENT.md              # Deployment & evaluation checklist
│   ├── SPRINT_1.md / SPRINT_2.md  # Sprint reports (+ 25 Dec final-polish addendum in Sprint 2)
│   ├── KANBAN.md                  # Kanban task export
│   ├── SLIDES_OUTLINE.md          # 10-slide presentation outline
│   └── uml/                       # 9 Mermaid diagrams + index (see docs/uml/README.md)
├── EventCheck_Project_Guide.pdf
├── .env.example                   # Backend env template (copy to backend/.env)
├── .gitignore
└── README.md
```

---

## Local Setup

### Prerequisites
- Python 3.12+ (a virtual environment is recommended)
- Node.js 20+ and npm
- PostgreSQL 16 (local server, Docker container, or a Neon database)

### 1. Database
Create a database/user for development and a separate database for tests, for example with `psql`:

```sql
CREATE USER eventcheck WITH PASSWORD 'changeme';
CREATE DATABASE eventcheck OWNER eventcheck;
CREATE DATABASE eventcheck_test OWNER eventcheck;
```

### 2. Backend (FastAPI + Alembic)

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt

cp .env.example .env          # Windows: copy .env.example .env
# Edit .env with DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET_KEY and QR_HMAC_SECRET

alembic upgrade head
python seed.py
uvicorn app.main:app --reload --port 8000
```

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

Generate secrets with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. In production the app refuses to start if the development JWT/QR secrets are left unchanged or `CORS_ORIGINS` is empty/wildcard.

### 3. Frontend (React + Vite)

```bash
cd frontend
cp .env.example .env.local    # Windows: copy .env.example .env.local
# .env.example sets VITE_API_BASE_URL=http://localhost:8000 and VITE_USE_MOCK=false (live backend)
npm install
npm run dev
```

> **Mock-mode gotcha:** in `frontend/src/services/api.js`, `USE_MOCK` is `true` unless `VITE_USE_MOCK` is exactly `"false"` — so if you skip creating `.env.local`, the SPA silently runs against the in-browser mock API (`frontend/src/services/mock/`) and nothing persists to PostgreSQL. Always copy `.env.example` first (or run with `VITE_USE_MOCK=false`).

Open `http://localhost:5173`. Production build check: `npm run build` (`tsc -b && vite build`). The frontend is a standalone npm project; Vercel builds from the `frontend` root directory.

---

## Demo Accounts

`python seed.py` is idempotent (per-row upserts by natural key: club slug, user email, event club+title, category event+name, ticket participant+event — re-running also repairs stale demo passwords and recomputes `reserved_count` from real ticket rows; on an empty database it runs the migrations itself). It creates the six ESTIN clubs, 13 accounts, 6 events with ticket categories, and realistic tickets (some `VALID`, some `USED`) so dashboards and the scanner can be demonstrated immediately.

Password for all demo accounts: **`EventCheck2026!`**

| Role | Email | Club |
|---|---|---|
| Admin (read-only) | `admin@estin.dz` | — |
| Organizer | `bytecraft.officer@estin.dz` | ByteCraft |
| Organizer | `nexus.officer@estin.dz` | Nexus |
| Organizer | `soai.officer@estin.dz` | SOAI |
| Organizer | `ldc.officer@estin.dz` | LDC |
| Organizer | `origo.officer@estin.dz` | ORIGO |
| Organizer | `rasa.officer@estin.dz` | RASA |
| Participant | `student@estin.dz` | — |
| Participant | `sarah.toumi@estin.dz` | — |
| Participant | `walid.haddad@estin.dz` | — |
| Participant | `ines.meziane@estin.dz` | — |
| Participant | `karim.brahimi@estin.dz` | — |
| Participant | `nour.belkacem@estin.dz` | — |

---

## Testing & Quality Checks

### Backend

```bash
cd backend

# Unit tests only (no database required): QR HMAC, weather eligibility/cache, dashboard helpers
pytest tests/test_qr_unit.py tests/test_weather_unit.py tests/test_dashboard_unit.py -v

# Full suite on real PostgreSQL (unit + integration + concurrency)
# PowerShell:
$env:TEST_DATABASE_URL = "postgresql+psycopg://eventcheck:changeme@localhost:5432/eventcheck_test"
# Linux/macOS:
# export TEST_DATABASE_URL="postgresql+psycopg://eventcheck:changeme@localhost:5432/eventcheck_test"
pytest -v

# Formatting & lint
black --check app tests
ruff check app tests
```

The full suite has **39 tests**: 20 pure unit tests (11 QR cases, 6 weather cases, 3 dashboard helpers) and 19 PostgreSQL integration tests (reservations, QR scan/check-in, dashboard). `conftest.py` switches `DATABASE_URL` to `TEST_DATABASE_URL` before importing the app and refuses to run PostgreSQL tests against SQLite or the production database. Concurrency tests cover a 10-thread race for the last seat and a 2-thread double-scan race.

### Frontend

```bash
cd frontend
npm run lint
npm run format:check
npm run build
```

CI (`.github/workflows/ci.yml`) runs both jobs on pushes and pull requests.

---

## API Summary

Interactive docs: `/docs` (Swagger UI) and `/redoc`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Liveness + database check |
| `POST` | `/auth/register` | — | Register a `PARTICIPANT`, returns JWT (201) |
| `POST` | `/auth/login` | — | Email/password login, returns JWT |
| `POST` | `/auth/token` | form | OAuth2 password form for Swagger “Authorize” |
| `GET` | `/auth/me` | user | Current user profile |
| `GET` | `/clubs` | — | List the six clubs |
| `GET` | `/events` | — | List/filter events (`club_id`, `event_type`, `upcoming_only`, `q`) |
| `GET` | `/events/{id}` | — | Event detail with categories and remaining quotas |
| `POST` | `/events` | organizer | Create an event for the organizer's club (201) |
| `POST` | `/events/{id}/categories` | organizer | Add a ticket category with quota (201) |
| `PATCH` | `/events/{id}/categories/{cid}` | organizer | Rename category / change quota |
| `POST` | `/events/{id}/reservations` | participant | Reserve one free ticket (atomic, 201) |
| `GET` | `/events/{id}/reservations` | organizer (owner) | Attendee list for an event |
| `GET` | `/events/{id}/weather` | — | Open-Meteo forecast for eligible outdoor events |
| `GET` | `/me/tickets` | user | My tickets with signed QR tokens |
| `GET` | `/tickets/{id}` | owner / club organizer | Ticket detail (QR token only for authorized users) |
| `POST` | `/scan/validate` | organizer | Verify HMAC + atomic `VALID → USED` check-in |
| `GET` | `/dashboard/admin` | admin | All-clubs participation totals and per-club counts |
| `GET` | `/dashboard/club` | organizer | Own-club totals and per-event counts |
| `GET` | `/dashboard/events/{event_id}` | owner organizer / admin | Per-event totals by ticket category |

**Dashboard response contract:** totals always include plain integers `events`, `participants`, `reservations` and `checkins`. The frontend also contains optional budget/expense presentation widgets; the deployed backend does not implement finance endpoints (`/events/{id}/budget`, `/events/{id}/expenses`). In live mode (`VITE_USE_MOCK=false`) the dashboard displays participation counts and falls back to zero finance values; finance editing is available only in the in-browser mock API (`VITE_USE_MOCK=true`).

---

## Deployment

The project uses managed free-tier services (no Dockerfile): **Vercel** (frontend) → **Render** (FastAPI) → **Neon** (PostgreSQL 16).

### Render (backend)
- Root directory: `backend`
- Build command: `pip install -r requirements.txt && alembic upgrade head`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Required environment variables:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon **unpooled** connection string (`postgresql+psycopg://...`) |
| `JWT_SECRET_KEY` | Strong random secret (startup fails in production if left as development default) |
| `QR_HMAC_SECRET` | Separate strong random secret — backend only |
| `CORS_ORIGINS` | `https://eventcheck-rho.vercel.app,http://localhost:5173,http://127.0.0.1:5173` (exact origins, comma-separated, no trailing slash) |
| `ENVIRONMENT` | `production` |
| `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `LOG_LEVEL`, `WEATHER_TIMEOUT_SECONDS`, `WEATHER_CACHE_TTL_SECONDS` | Optional (`HS256`, `60`, `INFO`, `4.0`, `600`) |

Seed the production database once (Render Shell or locally with the production `DATABASE_URL`): `python seed.py`.

### Vercel (frontend)
- Root directory: `frontend`
- Build command: `npm run build` · Output directory: `dist`
- Environment variables: `VITE_API_BASE_URL=https://eventcheck-backend-2cjb.onrender.com` and `VITE_USE_MOCK=false` (both baked in at build time via `frontend/.env.production`; redeploy after changing either)
- `frontend/vercel.json` rewrites every path to `/index.html` so deep links and refreshes work
- All dependencies are declared in `frontend/package.json` and locked in `frontend/package-lock.json`

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full deployment guide and evaluation checklist.

---

## Documentation

| Document | Contents |
|---|---|
| [docs/ADR.md](docs/ADR.md) | Architecture decisions: concurrency model, weather resilience, QR security, deployment |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Neon + Render + Vercel setup, environment variables, troubleshooting, checklist |
| [docs/SPRINT_1.md](docs/SPRINT_1.md) | Sprint 1 report: MVP vertical slice, objectives, obstacles, change of direction |
| [docs/SPRINT_2.md](docs/SPRINT_2.md) | Sprint 2 report: scanner, weather, tests, deployment, final deliverables |
| [docs/KANBAN.md](docs/KANBAN.md) | Kanban export with task status, owners, sprints and evidence |
| [docs/SLIDES_OUTLINE.md](docs/SLIDES_OUTLINE.md) | 10-slide presentation outline with live-demo script and verified results |
| [docs/uml/README.md](docs/uml/README.md) | UML index — all diagrams are **Mermaid** and render on GitHub |
| [docs/uml/use_case.md](docs/uml/use_case.md) | Mermaid use case diagram (guest / participant / organizer / admin / Open-Meteo) |
| [docs/uml/class_diagram.md](docs/uml/class_diagram.md) | Mermaid class diagram of the 5-table domain model and constraints |
| [docs/uml/component_diagram.md](docs/uml/component_diagram.md) | Mermaid component diagram: SPA layers, mock/live facade, FastAPI layering |
| [docs/uml/deployment.md](docs/uml/deployment.md) | Mermaid deployment diagram (Vercel / Render / Neon / Open-Meteo / CI) |
| [docs/uml/activity_reservation.md](docs/uml/activity_reservation.md) | Mermaid activity flowchart for reservation, anti-overbooking and QR generation |
| [docs/uml/sequence_reservation.md](docs/uml/sequence_reservation.md) | Mermaid sequence diagram for atomic reservation (all 404/409 branches) |
| [docs/uml/sequence_qr_scan.md](docs/uml/sequence_qr_scan.md) | Mermaid sequence diagram for QR validation and atomic check-in |
| [docs/uml/sequence_weather.md](docs/uml/sequence_weather.md) | Mermaid sequence diagram for weather eligibility, cache and fallback |
| [docs/uml/state_ticket.md](docs/uml/state_ticket.md) | Mermaid state machine for `VALID → USED` |

---

## Design Notes & Known Limitations

- **Three roles instead of two:** the brief expects participant and organizer roles; EventCheck adds a read-only `ADMIN` role for the cross-club participation dashboard. Registration always creates a `PARTICIPANT`, so public sign-up cannot escalate privileges.
- **Counter + row lock:** the implementation uses a `reserved_count` column on `ticket_categories`, updated in the same transaction while holding `SELECT ... FOR UPDATE`, with database CHECK constraints and a unique participant/event constraint as final protection.
- **Weather cache is per process:** the TTL cache lives in backend memory (thread-safe), so it resets on restart and is not shared between instances. This is intentional for a free single-instance deployment.
- **Finance widgets are mock-backed:** see the API summary note above.
- **Club showcase content is frontend-owned:** taglines, missions, teams, galleries and socials live in `frontend/src/content/clubs.js` (sourced from the official clubs document, photos in `frontend/public/assets/clubs/`). The backend `clubs` table stores only `name`, `slug`, `description` and `color`; events, quotas and counts on the showcase pages always come from the API.
- **Mock mode is the default when unset:** without `VITE_USE_MOCK=false` the SPA runs the in-browser mock (`frontend/src/services/api.js`). `.env.example` and `.env.production` both set it to `false` — copy the example file before local development.
- **Secrets:** `.env` files are git-ignored; only placeholder `.env.example` templates are committed. `QR_HMAC_SECRET` is never sent to the frontend.
