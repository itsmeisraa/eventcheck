# EventCheck Kanban — Implementation Task Export

**Project:** EventCheck (ESTIN Project 7)  
**Board columns:** Backlog · To do · In progress · In review · Done  
**Last updated:** 2026-12-26

> This file is the repository export of the team's Kanban board. Each completed task lists its owner, sprint and code evidence.

---

## Done

### [EC-01] PostgreSQL Schema, Constraints & Alembic Migration — Done
- **Owner:** Member 1 · **Sprint:** 1
- **Evidence:** `backend/app/models/`, `backend/alembic/versions/0001_initial_schema.py`
- Five tables (`clubs`, `users`, `events`, `ticket_categories`, `tickets`), enums, indexes, `CHECK (quota >= 0)`, `CHECK (0 <= reserved_count <= quota)`, `UNIQUE (participant_id, event_id)`, `UNIQUE (token_id)`, status/`used_at` consistency check, composite FK `(category_id, event_id)`, organizer club-binding check.

### [EC-02] Authentication (Argon2id + JWT HS256) & RBAC — Done
- **Owner:** Member 1 · **Sprint:** 1
- **Evidence:** `backend/app/core/security.py`, `backend/app/core/permissions.py`, `backend/app/routes/auth.py`, `backend/app/services/auth_service.py`
- Registration creates `PARTICIPANT`; login verifies Argon2id; JWT payload `{sub, role, club_id, type, iat, exp}`; protected routes use role dependencies plus service-level club/event ownership checks. Three roles: `PARTICIPANT`, `ORGANIZER`, read-only `ADMIN`.

### [EC-03] Clubs, Events & Ticket Category APIs — Done
- **Owner:** Member 1 · **Sprint:** 1
- **Evidence:** `backend/app/routes/events.py`, `backend/app/services/event_service.py`, `backend/app/schemas/events.py`
- List clubs/events with filters; create event for organizer's own club; add category; update category name/quota under row lock (cannot lower below `reserved_count`); attendee list for owned events.

### [EC-04] Atomic Reservation & Concurrency Tests — Done
- **Owner:** Member 1 · **Sprint:** 1
- **Evidence:** `backend/app/services/reservation_service.py`, `backend/tests/test_reservations_pg.py`
- `SELECT ... FOR UPDATE` on category row, duplicate/quota checks, transactional increment of `reserved_count`, `IntegrityError → 409`. Verified: 10-thread last-seat race yields exactly one `201` and nine `409`s, zero `500`s; quota `100 → 120` and lowering below reserved covered.

### [EC-05] HMAC-SHA256 QR Signing & Verification — Done
- **Owner:** Member 2 · **Sprint:** 1
- **Evidence:** `backend/app/services/qr_service.py`, `backend/tests/test_qr_unit.py`
- Deterministic `payload.signature` token signed with backend-only `QR_HMAC_SECRET`; constant-time `hmac.compare_digest`; `MALFORMED_TOKEN`, `INVALID_SIGNATURE`, `UNSUPPORTED_VERSION`. 11 unit test cases pass.

### [EC-06] Atomic QR Check-In & Duplicate Detection — Done
- **Owner:** Member 2 · **Sprint:** 2
- **Evidence:** `backend/app/services/scan_service.py`, `backend/app/routes/scan.py`, `backend/tests/test_scan_pg.py`
- Verifies HMAC, cross-checks ticket `jti`/`event_id`, enforces club ownership and optional event filter, then `UPDATE ... WHERE status='VALID' RETURNING used_at`. Second scan returns `409 ALREADY_USED` with original `used_at`/HH:MM. Verified: 2-thread race yields one `200` and one `409`; 6 integration tests pass.

### [EC-07] Open-Meteo Outdoor Weather Forecast — Done
- **Owner:** Member 2 · **Sprint:** 2
- **Evidence:** `backend/app/services/weather_service.py`, `backend/app/routes/weather.py`, `backend/tests/test_weather_unit.py`
- Eligibility gate (outdoor + coordinates + start within 7 days), 4 s timeout, thread-safe in-memory TTL cache (600 s default), WMO condition mapping, non-failing fallback. 6 unit tests pass with mocked HTTP transport.

### [EC-08] Participation Dashboard API — Done
- **Owner:** Member 2 · **Sprint:** 2
- **Evidence:** `backend/app/services/dashboard_service.py`, `backend/app/routes/dashboard.py`, `backend/tests/test_dashboard_pg.py`, `backend/tests/test_dashboard_unit.py`
- `/dashboard/admin`, `/dashboard/club`, `/dashboard/events/{event_id}` using grouped SQL and `COUNT(DISTINCT ...)`; counts are plain integers; role-scoped permissions verified by 5 integration tests + 3 helper unit tests.

### [EC-09] React Frontend, Public Site & Participant Passes — Done
- **Owner:** Member 3 · **Sprint:** 1–2
- **Evidence:** `frontend/src/App.tsx`, `frontend/src/pages/`, `frontend/src/components/` (incl. `landing/` sections), `frontend/src/services/` (apiClient + api.js facade + typed wrappers + mock), `frontend/src/content/clubs.js`
- Landing page (session splash, hero/club-story/how-it-works/open-to-everyone/scan-to-join sections), auth pages, events list with filters and list/grid/calendar views, event details with quotas/weather/reserve, clubs and club detail (content from `content/clubs.js` merged by slug with live API data), tickets with signed QR pass (`VALID`/`USED`), add-to-calendar, download and share.

### [EC-10] Organizer Portal & Mobile Scanner UI — Done
- **Owner:** Member 3 · **Sprint:** 2
- **Evidence:** `frontend/src/pages/OrganizerDashboardPage.tsx`, `frontend/src/pages/ScannerPage.tsx`, `frontend/src/services/scanApi.ts`
- Event/category creation, quota editing, attendee list, scanner with `html5-qrcode` camera + manual token entry, event filter, result states, recent scans, forged-QR demo, optional audio feedback.

### [EC-11] Participation Dashboard & Admin UI — Done
- **Owner:** Member 3 · **Sprint:** 2
- **Evidence:** `frontend/src/pages/DashboardPage.tsx`, `frontend/src/pages/AdminClubsPage.tsx`, `frontend/src/services/dashboardApi.ts`, `frontend/src/components/charts/`
- Role-aware KPIs/charts/breakdowns: admin sees all clubs; organizer sees own club/events; per-event category view; admin read-only clubs overview.

### [EC-12] Seed Data, CI & Deployment — Done
- **Owner:** Members 1 & 3 · **Sprint:** 1–2
- **Evidence:** `backend/seed.py`, `.github/workflows/ci.yml`, `docs/DEPLOYMENT.md`
- Idempotent seed: 6 clubs, 13 accounts, 6 events/categories, realistic tickets/check-ins. CI runs Black, Ruff, pytest on PostgreSQL 16, ESLint, Prettier and Vite build. Deployed live on Render (backend), Vercel (frontend), Neon (PostgreSQL).

### [EC-13] Documentation & UML — Done
- **Owner:** All · **Sprint:** 1–2
- **Evidence:** `README.md`, `docs/ADR.md`, `docs/DEPLOYMENT.md`, `docs/SPRINT_1.md`, `docs/SPRINT_2.md`, `docs/SLIDES_OUTLINE.md`, `docs/uml/*.md`
- ADR, deployment guide/checklist, sprint reports with mandatory lessons-learned section, slides outline, nine UML diagrams — all converted to **Mermaid** (index: `docs/uml/README.md`): use case, class, component, deployment, activity, reservation + QR-scan + weather sequences, ticket state.

### [EC-14] Repository Cleanup & Test/CI Hardening — Done
- **Owner:** Member 1 · **Sprint:** 2
- **Evidence:** repository root, `backend/alembic/env.py`, `backend/tests/conftest.py`, `frontend/vite.config.ts`, `frontend/package.json`
- Removed duplicate legacy backend, stray root artifacts and generated build cache; documented single backend; fixed Alembic URL precedence for test DB, aligned scan timestamp format with Pydantic, formatted frontend with Prettier, aligned Vite dev port `5173` with backend CORS defaults; local full suite 39/39 passing.

### [EC-15] Club Showcase Content, Landing Refresh & Final Polish — Done
- **Owner:** Member 3 (seed data refresh: Member 1) · **Sprint:** 2 (post-sprint polish, 25 Dec 2026)
- **Evidence:** `frontend/src/content/clubs.js`, `frontend/public/assets/clubs/` (27 club photos), `frontend/src/pages/LandingPage.tsx`, `ClubDetailPage.tsx`, `ClubsPage.tsx`, `frontend/src/components/landing/`, `Layout.tsx`, `StarBorder.jsx`, `backend/seed.py`
- Real club information (taglines, missions, teams, galleries, socials) sourced from the official clubs document into the frontend content layer, merged by slug with live API clubs/events; refreshed landing composition and mobile navigation; simplified the StarBorder effect; seed data aligned with the same club information. Documented as ADR §4 and in the Sprint 2 addendum.

---

## In Review
- None.

## In Progress
- None.

## To Do
- None for the current project scope.

## Backlog (future enhancements, not implemented)
- Club create/update/delete API and UI (clubs are seeded).
- Event edit/delete and category delete.
- Reservation cancellation / participant management actions.
- Dedicated backend finance endpoints (`/events/{id}/budget`, `/events/{id}/expenses`, finance dashboard fields) — currently only the in-browser mock API supports finance editing.
- Dashboard CSV export.
- Email reminders / notifications.
- Shared Redis cache if the backend scales beyond one instance.
