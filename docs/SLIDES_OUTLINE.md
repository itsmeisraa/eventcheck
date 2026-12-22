# EventTracker — Presentation Slide Outline (10 Slides)

1. **Title & Context**
   - **EventTracker**: ESTIN EventCheck (Project 7) with a simple participation dashboard.
   - 5 ESTIN clubs (ByteCraft, Nexus, SOAI, LDC, ORIGO), 100% free student events.
   - Team composition: to confirm; tech stack overview.

2. **The Problem & Scope**
   - Overbooking & duplicate registrations on popular free campus events.
   - Forged/screenshots of static QR tickets & double-entry at the door.
   - No centralized visibility into how many events, participants, reservations, and check-ins each club has.

3. **System Architecture & Deployment**
   - React + Vite + Tailwind (Vercel/Cloudflare Pages) → FastAPI + SQLAlchemy + Alembic (Render) → PostgreSQL 16 (Neon/Supabase) + Open-Meteo REST.
   - Clean 5-layer backend: `routes` → `services` → `models` / `schemas` / `core`.

4. **Data Model & Integrity Constraints (Class Diagram)**
   - 5 core tables (`clubs`, `users`, `events`, `ticket_categories`, `tickets`).
   - DB-level invariants: `UNIQUE(participant_id, event_id)`, `CHECK(reserved_count <= quota)`, composite FK `(category_id, event_id)`.

5. **Concurrency Control: Zero Overbooking (Activity Diagram & ADR-01)**
   - Single-transaction `SELECT ... FOR UPDATE` on `ticket_categories`.
   - Integration test asserts: 10 concurrent threads racing for the last seat → exactly 1 `201 Created`, 9 `409 Conflict`, zero `500`s; execution result to confirm.

6. **Security: HMAC-SHA256 QR & Atomic Check-In (Sequence & State Diagrams)**
   - Deterministic `payload.signature` signed with backend-only `QR_HMAC_SECRET`, verified via `hmac.compare_digest()`.
   - Atomic `UPDATE tickets SET status='USED', used_at=now() WHERE id=:id AND status='VALID'`.
   - Double scan returns `409` with exact server timestamp (`"Already scanned at HH:MM"`).

7. **Resilience & Participation Dashboard (ADR-02 / ADR-04)**
   - Pure 7-day outdoor eligibility + `4s` timeout + TTL cache + graceful `"Weather forecast unavailable"` fallback.
   - Dashboard counts via SQL `GROUP BY` / `COUNT(DISTINCT ...)` with no N+1 queries; all counters are plain integers.

8. **Agile Progress & Lessons Learned**
   - Core EventCheck vs participation dashboard & frontend + Kanban flow; sprint dates to confirm.
   - Key pivot: testing against real PostgreSQL (`TEST_DATABASE_URL`) instead of SQLite for true `FOR UPDATE` locking.

9. **Live Demo Walkthrough**
   - Student: register/login → browse & filter by club → view outdoor weather → reserve ticket → show QR.
   - Officer: scan QR (accepted → second scan rejected) → manage quotas → view club participation dashboard (events, participants, reservations, check-ins).
   - Admin: read-only all-clubs dashboard comparing the same four counts per club.

10. **Quality, CI/CD & Q&A**
    - GitHub Actions (`Black`, `Ruff`, `pytest` on PostgreSQL 16, `ESLint`, `Prettier`, `vite build`).
    - `/docs` Swagger UI, `/health`, and code-audit readiness.
