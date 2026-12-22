# Sprint 1 Report – EventCheck

**Period**: Week 1–2 (two weeks of part-time work)  
**Goal**: Build the vertical MVP path: authentication, event/category creation, reservation, ticket and QR display.

## 1. Sprint Objectives
- ✅ Initialize GitHub repository with Kanban board
- ✅ Implement user registration and login (JWT + bcrypt, Organizer/Participant roles)
- ✅ Enable organizers to create events and define ticket categories with quotas
- ✅ Implement safe ticket reservation logic (atomic transaction, quota enforcement, one-ticket-per-user-per-event)
- ✅ Generate HMAC-signed QR tokens and display them to participants
- ✅ Establish database schema (PostgreSQL via Neon) and Alembic migrations
- ✅ Set up CI/CD pipeline (GitHub Actions: lint, tests, build)
- ✅ Define initial UML diagrams (Use Case, Class) and ADR draft

## 2. Completed Tasks

| Task | Assignee | Status |
|------|----------|--------|
| Project initialization (repo, Kanban, responsibilities) | All | ✅ Done |
| Authentication system (register/login, JWT, password hashing) | Member A | ✅ Done |
| Event creation API (organizer-only) | Member A | ✅ Done |
| Ticket category definition with quota | Member A | ✅ Done |
| Safe reservation logic (row locking, quota check, uniqueness constraint) | Member A | ✅ Done |
| HMAC QR code signing & verification service | Member B | ✅ Done |
| Ticket display + QR code on participant page | Member B | ✅ Done |
| Organizer scanner (VALID→USED transition) | Member C | ✅ Done |
| Duplicate scan detection with timestamp | Member C | ✅ Done |
| Database models (User, Event, TicketCategory, Ticket) | Member A | ✅ Done |
| CI/CD pipeline (Black + Ruff, pytest, Vite build) | All | ✅ Done |
| Initial UML diagrams (Use Case, Class) | All | ✅ Done |
| ADR draft (data model, concurrency, security) | All | ✅ Done |
| Seed data script (demo users + event + categories) | Member A | ✅ Done |

## 3. Kanban Board Status

| Column | Tasks | Assignees |
|--------|---------|-----------|
| **Backlog / To do** | – | – |
| **In progress** | – | – |
| **In review** | – | – |
| **Done** | All sprint tasks | – |

## 4. Obstacles
- Aligning database schema across team members (resolved by sharing ER diagram via Git).
- Understanding row-level locking patterns for the first time (resolved by reviewing SQLAlchemy `FOR UPDATE` docs).
- Configuring environment variables for local development vs. deployment (resolved by creating `.env.example`).

## 5. Change of Direction & Lessons Learned
- **Initial thought**: Store a `reserved_count` column on `TicketCategory` and increment it transactionally.
- **Lesson learned**: A counter can drift if the process crashes between ticket insert and counter update. Decided to rely on the `tickets` table as the source of truth + `UNIQUE(participant_id, event_id)` constraint as final protection, with `SELECT ... FOR UPDATE` for locking. This is more robust and requires less state management.

## 6. Next Sprint (Sprint 2) Focus
- Scanner UX refinement (mobile-first camera integration).
- Weather integration (Open-Meteo API).
- Unit/integration test expansion.
- Deployment to Render + Vercel.
- Final UML diagrams (State Machine, Activity, Deployment).

---

**Sprint 1 Completed**: All MVP vertical slice features implemented and tested. Ready for Sprint 2 to complete scanner UX, weather, and deployment.