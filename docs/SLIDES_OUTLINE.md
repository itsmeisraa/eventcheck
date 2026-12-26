# EventCheck — Presentation Slide Outline (10 Slides)

**Project:** EventCheck (ESTIN GL 2025/2026, Project 7)  
**Team:** Member 1 (Backend core, DB, concurrency, CI) · Member 2 (QR, weather, dashboard API, ADR) · Member 3 (Frontend, scanner UX, deployment, docs)

---

## 1. Title & Context
- **EventCheck** — free student-club event platform for ESTIN.
- Six official clubs: **ByteCraft, Nexus, SOAI, LDC, ORIGO, RASA**.
- Hackathons, CTFs, datathons, cultural nights, trips and hikes — 100% free for students.
- Live URLs: frontend `eventcheck-rho.vercel.app` · backend `eventcheck-backend-2cjb.onrender.com/docs`.

## 2. Problem & Scope
- Popular free events suffer from **overbooking** and **duplicate registrations**.
- Static/screenshot tickets are easy to forge and reuse at the door.
- Clubs and administration lack centralized visibility into events, participants, reservations and check-ins.
- Goal: one-ticket-per-event guarantees, tamper-proof QR passes and a participation dashboard.

## 3. Architecture & Deployment
- **Frontend:** React 18 + TypeScript + Vite + Tailwind (Vercel).
- **Backend:** FastAPI + SQLAlchemy 2.0 + Alembic + Pydantic v2 (Render).
- **Database:** PostgreSQL 16 (Neon) with psycopg 3.
- **External API:** Open-Meteo weather (no API key, 4 s timeout, in-memory TTL cache).
- Clean separation: `routes → services → models/schemas/core`.
- Frontend data layer: typed wrappers → one `api.js` facade → live API (`apiClient.ts`) or in-browser mock; club showcase copy/photos live in `frontend/src/content/clubs.js`, events/counts always come from the API.

## 4. Data Model & Integrity Constraints
- Five tables: `clubs`, `users`, `events`, `ticket_categories`, `tickets`.
- Roles: `PARTICIPANT`, `ORGANIZER` (club-bound), read-only `ADMIN`.
- DB invariants:
  - `UNIQUE (participant_id, event_id)` → one ticket per student per event.
  - `CHECK (reserved_count <= quota)` and `CHECK (quota >= 0)` → anti-overbooking backstop.
  - Composite FK `(category_id, event_id)` → category must belong to the ticket's event.
  - `status` + `used_at` consistency check.

## 5. Concurrency Control: Zero Overbooking
- Single transaction: `SELECT ... FROM ticket_categories ... FOR UPDATE` locks the category row.
- Checks duplicate reservation and `reserved_count < quota`; inserts ticket and increments counter once; commits.
- `IntegrityError` mapped to HTTP 409, never 500.
- Quota updates acquire the same row lock and cannot drop below `reserved_count`.
- Verified by real PostgreSQL tests: 10-thread last-seat race → exactly **1 × 201**, **9 × 409**, **0 × 500**.

## 6. Security: HMAC-SHA256 QR & Atomic Check-In
- Token: `base64url(payload).base64url(HMAC-SHA256(QR_HMAC_SECRET, payload_b64))`; secret backend-only.
- Payload fields: `ticket_id`, `event_id`, `jti`, `issued_at`, `version`.
- Verification uses `hmac.compare_digest` and always re-checks the real database row.
- Check-in: `UPDATE tickets SET status='USED', used_at=now(), scanned_by=:uid WHERE id=:id AND status='VALID' RETURNING used_at`.
- Second scan → `409 ALREADY_USED` with original scan time; 2-thread race test → one `200`, one `409`.
- Passwords: Argon2id; sessions: HS256 JWT; RBAC + club ownership enforced in services.

## 7. Resilience & Participation Dashboard
- Weather eligible only for outdoor events with coordinates starting within 7 days.
- 4 s timeout, thread-safe in-memory TTL cache (600 s), graceful `"Weather forecast unavailable"` fallback.
- Dashboard APIs: `/dashboard/admin` (all clubs), `/dashboard/club` (own club), `/dashboard/events/{id}` (owner/admin).
- Aggregation via SQL `GROUP BY` and `COUNT(DISTINCT ...)`, no N+1 queries; all counts are plain integers.
- Frontend visualizes KPIs and breakdowns with Recharts; admin view is read-only.

## 8. Agile Progress & Lessons Learned
- **Sprint 1 (15–21 Dec 2026):** repo/schema/Alembic, auth/RBAC, events/categories, atomic reservations, QR service, frontend foundation.
- **Sprint 2 (22 Dec 2026):** scanner/check-in UX, Open-Meteo weather, participation dashboard API/UI, 39 tests, CI, live deployment, final docs.
- **Final polish (25 Dec 2026):** real club content/photos into the showcase pages, landing refresh, and all UML converted to Mermaid (9 diagrams).
- **Key pivots:** switched integration/concurrency testing from SQLite to real PostgreSQL 16 because SQLite ignores `FOR UPDATE`; added cached weather with fallback instead of calling the API on every page load.
- **Scope adjustment:** added read-only `ADMIN` role for cross-club dashboard; registration remains participant-only.

## 9. Live Demo Walkthrough
- **Participant:** sign in (`student@estin.dz`) → browse/filter events → open outdoor event (weather) → reserve free ticket → show QR pass in My Tickets.
- **Organizer:** sign in (`bytecraft.officer@estin.dz`) → create event/category or edit quota → open `/scanner` → scan QR (accepted) → scan again (rejected with original time) → foreign club rejected → view club dashboard.
- **Admin:** sign in (`admin@estin.dz`) → read-only all-clubs overview and per-event breakdown.
- Demo password for seeded accounts: `EventCheck2026!`.

## 10. Quality, CI/CD & Q&A
- **Tests:** 39 passing locally and in CI — 20 unit (11 QR, 6 weather, 3 dashboard helpers) + 19 PostgreSQL integration/concurrency (8 reservations, 6 scan, 5 dashboard).
- **CI:** GitHub Actions — Black, Ruff, pytest on PostgreSQL 16; ESLint, Prettier, TypeScript + Vite build; badge on README.
- **Docs:** README, ADR, DEPLOYMENT, SPRINT_1/2, KANBAN, SLIDES_OUTLINE, nine Mermaid UML diagrams (use case, class, component, deployment, activity, reservation/QR-scan/weather sequences, ticket state — index in `docs/uml/README.md`).
- **API docs / health:** `/docs` Swagger UI, `/redoc`, `/health`.
- Q&A — mention known limitation: finance widgets are mock-only; live backend exposes participation dashboard endpoints.
