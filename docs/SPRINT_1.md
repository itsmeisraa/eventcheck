# Sprint 1 Report — EventCheck

**Period:** 15–21 December 2026  
**Goal:** Build the vertical MVP path: authentication, event/category creation, atomic reservation, ticket generation and QR display.

## 1. Sprint Objectives
- [x] Initialize the GitHub repository, Kanban board and team responsibilities
- [x] Design the PostgreSQL schema (5 tables) and Alembic initial migration
- [x] Implement registration/login with Argon2id password hashing, HS256 JWT and role-based access control
- [x] Implement club, event and ticket-category APIs
- [x] Implement zero-overbooking reservation logic with row locking and database constraints
- [x] Implement HMAC-SHA256 QR token generation and display passes to participants
- [x] Seed realistic ESTIN clubs, demo accounts, events, categories and tickets
- [x] Set up the CI workflow (Black, Ruff, pytest, ESLint, Prettier, Vite build)
- [x] Draft the initial UML diagrams (use case, class) and the ADR

## 2. Completed Tasks

| Task | Assignee | Status |
|---|---|---|
| Repository setup, `.gitignore`, `.env.example` templates, Kanban and responsibilities | All | Done |
| PostgreSQL schema (clubs, users, events, ticket_categories, tickets) + Alembic `0001_initial_schema.py` | Member 1 | Done |
| Authentication and RBAC: Argon2id, HS256 JWT, `PARTICIPANT`/`ORGANIZER`/`ADMIN`, ownership checks | Member 1 | Done |
| Clubs, events and ticket-category APIs (create event/category, update name/quota) | Member 1 | Done |
| Atomic reservation service: `SELECT ... FOR UPDATE`, duplicate/quota checks, `401/403/404/409` handling | Member 1 | Done |
| HMAC-SHA256 QR signing service (`payload.signature`, constant-time verification) | Member 2 | Done |
| Participant ticket endpoints (`POST /events/{id}/reservations`, `GET /me/tickets`, `GET /tickets/{id}`) | Member 2 | Done |
| Frontend foundation: Vite + React + TypeScript + Tailwind, auth context, API client, router and guards | Member 3 | Done |
| Public/auth/events/clubs pages and participant QR ticket pass UI | Member 3 | Done |
| Seed script: 5 clubs, 12 accounts, 5 events with categories, realistic tickets and check-ins | Member 1 | Done |
| CI workflow for backend lint/tests and frontend lint/format/build | Member 3 | Done |
| Initial UML drafts (use case, class) and ADR draft | All | Done |

## 3. Kanban Board Status

| Column | Tasks |
|---|---|
| **Backlog / To do** | — |
| **In progress** | — |
| **In review** | — |
| **Done** | All Sprint 1 tasks above (see `docs/KANBAN.md` for the full task export) |

## 4. Obstacles and Resolutions
- **Schema consistency across layers:** models, Pydantic schemas and the Alembic migration had to agree on column types, enums and constraint names. Resolved by deriving the migration from the complete model metadata and re-checking constraints (notably `UNIQUE (participant_id, event_id)`, composite FK `(category_id, event_id)`, and `CHECK (reserved_count <= quota)`).
- **Concurrency with SQLAlchemy:** the team had not previously used `SELECT ... FOR UPDATE` in production-style code. Resolved by reviewing SQLAlchemy locking semantics, locking the category row first, and mapping `IntegrityError` to HTTP 409.
- **Local vs deployed configuration:** resolved with placeholder `.env.example` files, a shared config loader and production guards that reject default secrets or wildcard CORS.
- **Frontend/backend contract:** keeping error payloads structured (`{code, message, used_at?}` for scan errors and string details for validation) made the UI mapping straightforward.

## 5. Changement de Cap et Leçons Apprises (Change of Direction & Lessons Learned)
- **Initial plan:** test the API against an in-memory SQLite database for speed and rely on a `COUNT(*)` of tickets under an application lock.
- **Pivot:** SQLite ignores `SELECT ... FOR UPDATE`, so concurrency tests there would be misleading. The team switched all integration/concurrency tests to a real **PostgreSQL 16** database via `TEST_DATABASE_URL` and kept a dedicated `reserved_count` column maintained under the category row lock, backed by `CHECK` and `UNIQUE` constraints.
- **Lesson learned:** the database is part of the business rule, not just storage. Row-level locking plus database constraints gave a simple transaction that can be verified with real multi-threaded tests.
- **Scope adjustment:** the brief describes participant and organizer roles; a read-only `ADMIN` role was added for the cross-club participation dashboard, while public registration always creates a `PARTICIPANT`.

## 6. Next Sprint (Sprint 2) Focus
- Mobile-first scanner UX with atomic `VALID → USED` check-in and duplicate-scan timestamp
- Open-Meteo weather integration for outdoor events within 7 days (timeout, cache, fallback)
- Participation dashboard API (admin, club and per-event scopes) and dashboard UI
- Unit tests, PostgreSQL integration tests and concurrency tests
- Production deployment on Render + Vercel + Neon and final documentation

---

**Sprint 1 outcome:** the MVP vertical slice (auth → event/categories → reservation → ticket/QR) was implemented and the foundation for Sprint 2 was ready.
