# Sprint 2 Report — EventCheck

**Period:** 22 December 2026  
**Goal:** Finish QR check-in, weather, participation dashboard, tests, deployment and documentation.

## 1. Sprint Objectives
- [x] Implement atomic QR check-in (`VALID → USED`) with `used_at` and `scanned_by`
- [x] Reject duplicate scans with `409 ALREADY_USED` and the original scan time (HH:MM + ISO timestamp)
- [x] Refine the mobile-first scanner UI (camera + manual token entry, event filter, clear result states)
- [x] Integrate Open-Meteo weather for outdoor events within 7 days (timeout, cache, graceful fallback)
- [x] Implement the participation dashboard API and role-aware dashboard UI
- [x] Expand unit tests and add PostgreSQL integration/concurrency tests
- [x] Deploy the backend on Render, frontend on Vercel and database on Neon
- [x] Finalize ADR, deployment guide, sprint reports, Kanban export, slides and UML diagrams

## 2. Completed Tasks

| Task | Assignee | Status |
|---|---|---|
| Atomic scan service: `UPDATE ... WHERE status='VALID' RETURNING used_at`, `404/422/403/409` error codes | Member 2 | Done |
| Duplicate-scan response using original server `used_at` (`ALREADY_USED`, "Already scanned at HH:MM") | Member 2 | Done |
| Scanner page: `html5-qrcode` camera + manual token entry, event filter, recent scans, feedback sounds, forged-token test | Member 3 | Done |
| Open-Meteo integration: eligibility gate, 4 s timeout, in-memory TTL cache (600 s), fallback and WMO conditions | Member 2 | Done |
| Participation dashboard API: `/dashboard/admin`, `/dashboard/club`, `/dashboard/events/{id}` with N+1-free SQL aggregation | Member 2 | Done |
| Dashboard UI and read-only admin clubs overview (Recharts KPIs/charts, role-aware views) | Member 3 | Done |
| Unit tests (20): QR HMAC (11), weather eligibility/cache/fallback (6), dashboard helpers (3) | Member 1 | Done |
| PostgreSQL integration/concurrency tests (19): reservations (8), scan (6), dashboard (5) | Member 1 | Done |
| CI pipeline: Black, Ruff, pytest on PostgreSQL 16, ESLint, Prettier, TypeScript + Vite build | Member 3 | Done |
| Render + Vercel + Neon deployment, CORS and production secret configuration, live smoke tests | Member 3 | Done |
| Final documentation: ADR, DEPLOYMENT, SPRINT 1/2, KANBAN, SLIDES_OUTLINE, README, UML diagrams | All | Done |

## 3. Scanner UX Details
- Designed mobile-first for an organizer standing at the entrance.
- Supports camera scanning via `html5-qrcode` and manual QR token entry, with an optional event filter and a recent-scans history.
- Distinct feedback states:
  - **Accepted:** ticket consumed once, marked `USED`, shows participant name and check-in time.
  - **Already used (`409 ALREADY_USED`):** shows the original scan time, e.g. "Already scanned at 14:30".
  - **Invalid/malformed signature (`422`):** `INVALID_SIGNATURE`, `MALFORMED_TOKEN` or `UNSUPPORTED_VERSION`.
  - **Wrong club (`403 WRONG_CLUB`) / wrong event (`409 WRONG_EVENT`):** explicit authorization/context errors.
  - **Network error:** clear connection/cold-start message without a false success state.
- Prevents accidental double submission in the browser while the backend atomic `UPDATE` remains the source of truth.

## 4. Weather Integration Details
- Eligible only when `is_outdoor = True`, coordinates are present, and the event starts between now and 7 days ahead.
- Calls `https://api.open-meteo.com/v1/forecast` with no API key for daily max/min temperature, precipitation probability, max wind and WMO weather code.
- Hard timeout of 4 seconds (`WEATHER_TIMEOUT_SECONDS`), thread-safe in-memory TTL cache of 600 seconds (`WEATHER_CACHE_TTL_SECONDS`) keyed by rounded coordinates + target date.
- On timeout, HTTP error or malformed response, returns `available=false` with "Weather forecast unavailable"; ticket booking and event details continue normally.

## 5. Test Coverage

The backend suite has **39 passing tests** locally and in CI:

### Unit tests — 20 (no database)
- `test_qr_unit.py` (11 cases): valid round-trip and determinism, tampered payload, tampered signature, wrong secret, malformed tokens, unsupported version.
- `test_weather_unit.py` (6 cases): indoor ineligibility, beyond-7-days ineligibility, missing coordinates/past event, cache hit making one HTTP call, timeout fallback, upstream error/malformed payload fallback.
- `test_dashboard_unit.py` (3 cases): non-negative remaining seats, SQL aggregate coercion, plain-integer totals.

### PostgreSQL integration tests — 19
- `test_reservations_pg.py` (8): successful reservation, duplicate `409`, quota full `409`, wrong event/category `404`, auth/role checks, organizer ownership and admin read-only, quota update `100 → 120` and lowering below reserved blocked, 10-thread last-seat race (`201` + nine `409`, zero `500`).
- `test_scan_pg.py` (6): ticket authorization and no secret leak, first scan `200` + second scan `409` with original `used_at`, participant/admin cannot scan (`403`), wrong club vs wrong event errors, malformed/tampered/missing-ticket errors, 2-thread double-scan race (one success, one `409`).
- `test_dashboard_pg.py` (5): admin counts every club, clubs with no events included, organizer scoped to own club, per-event categories and permissions, dashboard role matrix.

## 6. Kanban Board Status

| Column | Tasks |
|---|---|
| **Backlog / To do** | — |
| **In progress** | — |
| **In review** | — |
| **Done** | All Sprint 2 tasks above (see `docs/KANBAN.md`) |

## 7. Obstacles and Resolutions
- **Render cold start:** free instances sleep, so the first API call can take ~30–50 s. Resolved with a frontend cold-start banner driven by slow-request detection in the API client.
- **SPA deep links on Vercel:** added `frontend/vercel.json` rewrites to `/index.html`.
- **CORS and production config:** explicit origin list and startup validation prevent wildcard CORS/default secrets in production.
- **CI reliability:** the Alembic environment was adjusted so an explicit test URL is not overridden by cached application settings, and integration tests always run against the dedicated PostgreSQL service with `TEST_DATABASE_URL`.
- **Frontend formatting:** Prettier was applied across `src/**/*.{ts,tsx,css}` and enforced in CI with `format:check`.

## 8. Changement de Cap et Leçons Apprises (Change of Direction & Lessons Learned)
- **Weather:** initially considered a direct Open-Meteo call on every page load; switched to an eligibility gate + 4 s timeout + in-memory TTL cache + neutral fallback to avoid blocking event pages on a slow public API.
- **Scanner duplicate handling:** initially envisioned a simple read-then-write status check; switched to a single conditional `UPDATE ... WHERE status='VALID' RETURNING used_at` so two concurrent scans cannot both succeed, with the original timestamp returned on `409`.
- **Testing:** moved from SQLite-only unit tests to real PostgreSQL integration and concurrency tests for anything involving locking and uniqueness; this caught the real database behavior that SQLite cannot simulate.
- **Limitations learned:** a per-process weather cache is acceptable for a free single-instance deployment but is lost on restart; the frontend finance widgets require backend endpoints that are currently mock-only, so live dashboards rely on the implemented participation counts.

## 9. Final Deliverables Checklist
- [x] Deployed frontend URL (Vercel): https://eventcheck-rho.vercel.app
- [x] Deployed backend URL (Render): https://eventcheck-backend-2cjb.onrender.com with `/docs` and `/health`
- [x] Live workflow available: organizer → event/categories → participant → reservation → QR → scan → duplicate rejection
- [x] Demo accounts working (admin, 6 organizers, 6 participants; password `EventCheck2026!`)
- [x] Kanban board populated with tasks, statuses and owners (`docs/KANBAN.md`)
- [x] Sprint reports committed (`docs/SPRINT_1.md`, `docs/SPRINT_2.md`)
- [x] `docs/ADR.md` and `docs/DEPLOYMENT.md` committed
- [x] `README.md` with description, team, live links, CI badge, setup, API summary and demo accounts
- [x] Source code in GitHub with Alembic migration, seed data and CI workflow
- [x] UML diagrams (use case, class, sequence, state, activity, deployment)
- [x] Presentation outline (`docs/SLIDES_OUTLINE.md`) and slide deck material
- [x] 39 backend tests passing (20 unit + 19 PostgreSQL integration/concurrency)

## 10. Final Summary
EventCheck delivers a complete MVP:

- Participants browse free ESTIN club events, reserve one ticket per event atomically, view weather for eligible outdoor events, and display HMAC-signed QR passes.
- Organizers create events and quota-limited categories, manage quotas, view attendees, scan QR tickets at the door, and monitor club participation.
- Admins have a read-only cross-club participation dashboard.
- All mandatory constraints (zero overbooking, anti-fraud QR, one-ticket-per-event) are enforced in transactions and database constraints and verified by automated tests.
- Live at https://eventcheck-rho.vercel.app (frontend) and https://eventcheck-backend-2cjb.onrender.com (backend).

**Team:** 3 members contributed across backend core/concurrency, QR/weather/dashboard and frontend/deployment/documentation.

## 11. Post-Sprint Final Polish (25 December 2026)

After the Sprint 2 deliverables above, a final polish pass landed on 25 Dec 2026 (tracked as EC-15 in `docs/KANBAN.md`):

- **Real club content:** taglines, missions, team rosters, galleries and socials for the six clubs were transcribed from the official clubs document into `frontend/src/content/clubs.js`, with 27 real club photos under `frontend/public/assets/clubs/`; `ClubsPage`, `ClubDetailPage` and the landing page merge this content (by club slug) with live API events/counts. Seed data in `backend/seed.py` was aligned to the same information.
- **Landing & layout refresh:** reworked landing composition (hero, club stories, how-it-works, open-to-everyone, scan-to-join sections), mobile navigation/layout fixes, and a simplified `StarBorder` effect; the session splash (`SplashExperience`, `ec_intro_seen`) stays.
- **Documentation sync (26 Dec 2026):** all UML diagrams converted from PlantUML to **Mermaid** and extended to 9 diagrams (added component, reservation-sequence and weather-sequence diagrams, plus a `docs/uml/README.md` index); ADR gained §4 on frontend content ownership and the mock/live facade; `README.md` and `DEPLOYMENT.md` corrected for the seed upsert behaviour and the `VITE_USE_MOCK` default-true semantics.

No behaviour changed in this pass: the same 39 backend tests, the same 19 API endpoints, and the same deployment topology as §9–§10.
