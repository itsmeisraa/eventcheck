# EventCheck Deployment Guide

This guide explains how EventCheck is deployed on free-tier managed services:

- **Backend:** Render Web Service (FastAPI + Uvicorn)
- **Database:** Neon PostgreSQL
- **Frontend:** Vercel (React + Vite static SPA)
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)

## 1. Current Live Deployment

| Service | URL / setting |
|---|---|
| Frontend | https://eventcheck-rho.vercel.app (Vercel root directory: `frontend`) |
| Backend | https://eventcheck-backend-2cjb.onrender.com (Render root directory: `backend`) |
| Swagger UI | https://eventcheck-backend-2cjb.onrender.com/docs |
| Health check | https://eventcheck-backend-2cjb.onrender.com/health |
| Repository | https://github.com/itsmeisraa/eventcheck |

The backend runs on Render's free tier and sleeps after inactivity. The first request after sleep may take ~30–50 s; the frontend shows a cold-start banner while the API wakes. A CORS preflight fails whenever `CORS_ORIGINS` does not contain the exact frontend origin (scheme + host, no trailing slash).

## 2. Database Setup (Neon)

1. Create a Neon account and a project (for example `eventcheck`).
2. Copy the PostgreSQL connection string from the Neon dashboard. Use the **unpooled/direct** host with `psycopg` 3 (avoid the `-pooler` host for this synchronous SQLAlchemy setup). The app normalizes `postgres://` or `postgresql://` URLs to `postgresql+psycopg://`.
3. Keep the connection string for the Render `DATABASE_URL` environment variable. Never commit it to Git.
4. Apply migrations and seed demo data from a machine with the production `DATABASE_URL` in `.env`, or from Render's Shell:

   ```bash
   cd backend
   alembic upgrade head
   python seed.py
   ```

`seed.py` is idempotent by **upsert**, not by skipping: rows are matched by natural key (club slug, user email, event club+title, category event+name, ticket participant+event) and refreshed in place — descriptions/colors, quotas, event dates, ticket status/`used_at`, and even demo passwords that no longer match are repaired, and `reserved_count` is recomputed from the real ticket rows. On an empty database it applies the Alembic migrations itself, so `python seed.py` alone is enough on a fresh database.

For local development and tests, a local PostgreSQL 16 server or Docker container works equally well (see `README.md`). Tests require a separate `TEST_DATABASE_URL` database and refuse to run against SQLite or the production database.

## 3. Backend Deployment (Render)

1. Create a Render Web Service and connect the GitHub repository.
2. Configure:
   - **Root Directory:** `backend`
   - **Runtime:** Python
   - **Build Command:** `pip install -r requirements.txt && alembic upgrade head`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/health`
3. Add environment variables in the Render dashboard:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Neon unpooled connection string (`postgresql+psycopg://...`) |
   | `JWT_SECRET_KEY` | Strong random secret, e.g. `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
   | `QR_HMAC_SECRET` | Different strong random secret — backend only, never exposed to the frontend |
   | `CORS_ORIGINS` | `https://eventcheck-rho.vercel.app,http://localhost:5173,http://127.0.0.1:5173` |
   | `ENVIRONMENT` | `production` |
   | `JWT_ALGORITHM` | `HS256` (optional) |
   | `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` (optional) |
   | `LOG_LEVEL` | `INFO` (optional) |
   | `WEATHER_TIMEOUT_SECONDS` | `4.0` (optional) |
   | `WEATHER_CACHE_TTL_SECONDS` | `600` (optional) |

4. Deploy. In production the app refuses to start if `JWT_SECRET_KEY` or `QR_HMAC_SECRET` still equals the development default, or if `CORS_ORIGINS` is empty or contains `*`.
5. Run the seed once against the Neon database (`python seed.py` in Render Shell, or locally with `DATABASE_URL` pointing at Neon).

There is no Render "keepalive" setting required; free instances sleep after inactivity and wake on the first request.

## 4. Frontend Deployment (Vercel)

1. Create a Vercel project and import the GitHub repository.
2. Configure:
   - **Framework Preset:** Vite (auto-detected)
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build` (`tsc -b && vite build`)
   - **Output Directory:** `dist`
   - **Install Command:** `npm ci` (or default `npm install`)
3. Add the build-time environment variable:

   | Variable | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://eventcheck-backend-2cjb.onrender.com` |
   | `VITE_USE_MOCK` | `false` (must be exactly `"false"` — see below) |

   Vite embeds `VITE_*` variables at build time, so **redeploy after changing `VITE_API_BASE_URL`**. No backend secret belongs in Vercel environment variables. Note the mock switch semantics in `frontend/src/services/api.js`: `USE_MOCK` is `true` unless `VITE_USE_MOCK` is exactly `"false"`, so an unset variable silently enables the in-browser mock (login appears to work, but nothing reaches PostgreSQL, and the mock-only finance widgets become editable). `frontend/.env.production` already pins both variables for the Vercel build.
4. `frontend/vercel.json` rewrites every path to `/index.html`, so client-side routes (`/events`, `/login`, `/tickets`, `/scanner`, `/dashboard`, …) work on refresh and deep links.
5. All frontend dependencies are declared in `frontend/package.json` and locked in `frontend/package-lock.json`; the `frontend` directory builds standalone without a repository-root `package.json`.

## 5. Environment Variables Summary

| Variable | Where | Required | Description |
|---|---|---|---|
| `DATABASE_URL` | Backend (Render) / `backend/.env` | Yes | PostgreSQL URL, normalized to `postgresql+psycopg://` |
| `TEST_DATABASE_URL` | Backend tests / CI | For PostgreSQL tests | Separate test database; tests refuse to reuse production or SQLite |
| `JWT_SECRET_KEY` | Backend | Yes (production) | HS256 signing key |
| `JWT_ALGORITHM` | Backend | No (default `HS256`) | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | No (default `60`) | Access token lifetime |
| `QR_HMAC_SECRET` | Backend only | Yes (production) | HMAC-SHA256 secret for QR tickets |
| `CORS_ORIGINS` | Backend | Yes (production) | Comma-separated exact allowed origins |
| `ENVIRONMENT` | Backend | Recommended (`production`) | Enables production secret/CORS validation |
| `LOG_LEVEL` | Backend | No (default `INFO`) | Logging level |
| `WEATHER_TIMEOUT_SECONDS` | Backend | No (default `4.0`) | Open-Meteo request timeout |
| `WEATHER_CACHE_TTL_SECONDS` | Backend | No (default `600`) | In-memory weather cache TTL |
| `VITE_API_BASE_URL` | Frontend (Vercel) / `frontend/.env.local` | Yes | Backend base URL baked into the SPA build |
| `VITE_USE_MOCK` | Frontend | Recommended (`false`) | `false` = live FastAPI backend; `true` = in-browser demo mock |

## 6. Post-Deployment Smoke Test (Live Workflow)

1. Open https://eventcheck-backend-2cjb.onrender.com/health → `{"status":"ok","service":"eventcheck-api","database":"connected"}`.
2. Open https://eventcheck-backend-2cjb.onrender.com/docs → Swagger UI loads.
3. Open https://eventcheck-rho.vercel.app → landing page loads (allow time for Render cold start).
4. **Participant flow:**
   - Sign in as `student@estin.dz` / `EventCheck2026!` (or register a new account, which is always a `PARTICIPANT`).
   - Browse `/events`, open an event, view quota and (for outdoor events within 7 days) the weather forecast.
   - Reserve one ticket → open `/tickets` and display the QR pass. A second reservation for the same event returns 409.
5. **Organizer flow:**
   - Sign in as `bytecraft.officer@estin.dz` / `EventCheck2026!`.
   - `/organizer`: create an event, add a ticket category/quota, rename or update a quota, view attendees.
   - `/scanner`: scan a participant QR (camera or manual token) → first scan `200 ACCEPTED`; second scan `409 ALREADY_USED` with the original `used_at`. Scanning another club's ticket returns `403 WRONG_CLUB`.
   - `/dashboard`: view the club participation dashboard.
6. **Admin flow:**
   - Sign in as `admin@estin.dz` / `EventCheck2026!` → `/admin/clubs` and `/dashboard` show all-club participation counts read-only. Admins cannot scan (403).

**Note on finance widgets:** the frontend includes optional budget/expense panels that call `/events/{id}/budget` and `/events/{id}/expenses`. These endpoints exist only in the in-browser mock API; live mode displays participation counts and zero finance defaults. See `README.md`.

## 7. Demo Accounts and Seed Data

Run `python seed.py` once per empty database — and freely re-run it later, since upserts repair drift instead of duplicating (password for all accounts: `EventCheck2026!`):

- **Admin:** `admin@estin.dz`
- **Organizers:** `bytecraft.officer@estin.dz`, `nexus.officer@estin.dz`, `soai.officer@estin.dz`, `ldc.officer@estin.dz`, `origo.officer@estin.dz`, `rasa.officer@estin.dz`
- **Participants:** `student@estin.dz`, `sarah.toumi@estin.dz`, `walid.haddad@estin.dz`, `ines.meziane@estin.dz`, `karim.brahimi@estin.dz`, `nour.belkacem@estin.dz`

The script also creates the six clubs, six events with ticket categories, and realistic `VALID` / `USED` tickets and check-ins.

## 8. GitHub Actions CI

`.github/workflows/ci.yml` runs on pushes to `main`, `develop`, `feat/*`, `fix/*` and on pull requests to `main`/`develop`:

- **Backend job** — Python 3.12, PostgreSQL 16 service container:
  - `black --check app tests`
  - `ruff check app tests`
  - `pytest -v` with `TEST_DATABASE_URL` pointing at the PostgreSQL service (20 unit + 19 integration/concurrency tests)
- **Frontend job** — Node 20:
  - `npm ci`
  - `npm run lint` (ESLint)
  - `npm run format:check` (Prettier)
  - `npm run build` (TypeScript + Vite)

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `/health` fails or returns 500 | Database unreachable / wrong URL | Verify `DATABASE_URL` and that the Neon project is active; use the unpooled host |
| App fails at startup in production | Default JWT/QR secret or wildcard/empty `CORS_ORIGINS` | Set strong secrets and explicit origins |
| Browser CORS error on API call | Origin missing from `CORS_ORIGINS` | Add the exact Vercel origin and local dev origin, no trailing slash |
| Frontend calls localhost:8000 in production | `VITE_API_BASE_URL` not set or not rebuilt | Set the Render URL on Vercel and redeploy |
| Login works but reservations/scans never reach the backend (or finance editing suddenly works) | App is in mock mode: `VITE_USE_MOCK` unset or not exactly `"false"` (`USE_MOCK` defaults to `true`) | Copy `frontend/.env.example` to `.env.local` locally / set `VITE_USE_MOCK=false` on Vercel, then rebuild/redeploy |
| 404 on deep link refresh (`/events`, `/scanner`) | SPA rewrite missing | Keep `frontend/vercel.json` rewrites to `/index.html` |
| Reserve returns 500 | Unexpected DB failure | Under normal quota/duplicate races the API returns 409; check database logs/migrations |
| QR scan says invalid signature | Token signed with another secret or tampered | Verify `QR_HMAC_SECRET` is consistent on the backend; tokens are backend-only |
| Weather shows "Weather forecast unavailable" | Event ineligible (indoor, past, beyond 7 days, no coordinates) or upstream timeout/outage | Set `is_outdoor=True` and coordinates with a start within 7 days; fallback is intentional |
| Finance panel shows zeros in live mode | Finance endpoints are mock-only | Expected for the current backend; use participation dashboard counts |
| First request takes 30–50 s | Render free-tier cold start | Wait for the frontend cold-start banner to clear |

## 10. Evaluation Checklist

- [x] Backend deployed on Render; `/health` and `/docs` operational
- [x] Frontend deployed on Vercel; SPA routes work on refresh
- [x] Database migrated with Alembic and seeded with demo data
- [x] Live workflow: organizer → event/categories → participant → reserve → QR → scanner → duplicate rejection
- [x] Demo accounts working for admin, organizer and participant roles
- [x] Unit tests (20) and PostgreSQL integration/concurrency tests (19) passing
- [x] GitHub Actions CI configured for backend and frontend with status badge in README
- [x] `README.md` with project description, team, live links, CI badge, setup and demo accounts
- [x] `docs/ADR.md`, `docs/SPRINT_1.md`, `docs/SPRINT_2.md`, `docs/KANBAN.md`, `docs/SLIDES_OUTLINE.md` present and accurate
- [x] UML diagrams present, all in Mermaid and rendering on GitHub: use case, class, component, deployment, activity, reservation/QR-scan/weather sequences, ticket state (`docs/uml/README.md`)
- [x] `.gitignore` excludes `.env`; placeholder `.env.example` files committed without secrets
- [x] Single FastAPI backend in `backend/`; duplicate backend and stray artifacts removed

---

Keep all production secrets in hosting environment variables. Only placeholder values belong in `.env.example`.
