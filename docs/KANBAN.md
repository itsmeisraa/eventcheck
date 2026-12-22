# EventTracker Implementation Checklist (Kanban Export)

Columns: **Backlog** · **In Progress** · **In Review** · **Done**

> **Status note:** the repository has one commit (`df7c8eb first commit`) and the EventTracker work is uncommitted. Statuses below describe what is present in the audited working tree. Sprint numbers and assignees cannot be verified and are marked **to confirm**.

---

## Done in the working tree

### [ET-01] PostgreSQL Schema & Alembic Initial Migration
- **Owner / sprint:** to confirm
- Evidence: `backend/app/models/`, `backend/alembic/versions/0001_initial_schema.py`
- Constraints present: five tables, `CHECK (quota >= 0)`, `CHECK (0 <= reserved_count <= quota)`, `UNIQUE (participant_id, event_id)`, `UNIQUE (token_id)`, status check, composite FK `(category_id, event_id)`.

### [ET-02] Auth (Argon2id + JWT) & RBAC
- **Owner / sprint:** to confirm
- Evidence: `backend/app/core/security.py`, `backend/app/core/permissions.py`, `backend/app/routes/auth.py`
- `POST /auth/register` creates `PARTICIPANT`; login verifies Argon2id; protected routes use role dependencies and service-level ownership checks.

### [ET-03] Events, Categories & Atomic Reservation
- **Owner / sprint:** to confirm
- Evidence: `backend/app/services/event_service.py`, `backend/app/services/reservation_service.py`, `backend/tests/test_reservations_pg.py`
- `POST /events/{id}/reservations` locks the category row and rejects duplicates/over-quota in one transaction. The 10-thread test asserts one `201` and nine `409`s; execution result to confirm.

### [ET-04] HMAC-SHA256 QR & Atomic Check-In
- **Owner / sprint:** to confirm
- Evidence: `backend/app/services/qr_service.py`, `backend/app/services/scan_service.py`, `backend/app/routes/scan.py`, `backend/tests/test_scan_pg.py`
- HMAC verification uses `hmac.compare_digest`; check-in is an atomic `UPDATE ... WHERE status='VALID'`. A second scan returns `409` with the original `used_at`. The two-thread test asserts `[200, 409]`; execution result to confirm.

### [ET-05] Open-Meteo Outdoor Weather Forecast
- **Owner / sprint:** to confirm
- Evidence: `backend/app/services/weather_service.py`, `backend/app/routes/weather.py`
- Eligibility gate, 4 s timeout, in-memory TTL cache, and non-failing fallback.

### [ET-06] Participation Dashboard API
- **Owner / sprint:** to confirm
- Evidence: `backend/app/services/dashboard_service.py`, `backend/app/routes/dashboard.py`
- Admin, club, and per-event endpoints return plain-integer counts with grouped SQL.

### [ET-07] React Frontend & Scanner
- **Owner / sprint:** to confirm
- Evidence: `frontend/src/App.tsx`, `frontend/src/pages/`, `frontend/src/components/ScannerPage.tsx`
- Login/register, events, event detail, QR ticket, organizer forms, scanner, and cold-start banner.

### [ET-08] Participation Dashboard UI
- **Owner / sprint:** to confirm
- Evidence: `frontend/src/pages/DashboardPage.tsx`, `frontend/src/services/dashboardApi.ts`
- Role-aware counts per club/event/category.

### [ET-09] CI, Seed Data & Docs
- **Owner / sprint:** to confirm
- Evidence: `.github/workflows/ci.yml`, `backend/seed.py`, `docs/`
- CI defines Black, Ruff, pytest, ESLint, Prettier, and Vite build; seed creates five ESTIN clubs and demo accounts.

---

## In Review
- Final audit and CI/pytest execution results: see final audit report.

## In Progress
- **[ET-10] Production Smoke Test** — `/health` and live demo accounts on the deployed stack. URLs pending.

## Backlog (not implemented)
- Club create/update/delete API and UI.
- Event edit/delete and category delete.
- Reservation cancellation and participant management actions.
- Dashboard CSV export.
- Email reminders.
