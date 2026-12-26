# Architecture Decision Record — EventCheck

**Status:** Accepted  
**Date:** 2026-12-22 (§4 added 2026-12-26)  
**Authors:** EventCheck Team

## 1. Data Model and Concurrency

### Decision
Use a **counter column (`ticket_categories.reserved_count`) locked with `SELECT ... FOR UPDATE`**, backed by database `CHECK` constraints and `UNIQUE (participant_id, event_id)` on `tickets`, inside one PostgreSQL transaction per reservation.

### Context
EventCheck must prevent two failures for free student events:

1. **Overbooking** — two concurrent reservations both see the last seat and both create a ticket.
2. **Duplicate ticketing** — one participant reserves two tickets for the same event.

The project brief requires zero overbooking and at most one ticket per participant per event.

### Considered Options

| Option | Mechanism | Pros | Cons |
|---|---|---|---|
| **A. Plain counter without locking** | Read `reserved_count`, check quota, insert ticket, increment | Simple, fast | Race condition allows overbooking |
| **B. Count tickets under a lock** | Lock the category row, `COUNT(*)` tickets, insert ticket | Truth lives in the tickets table | Count query scans tickets on each reservation; still relies on uniqueness constraints |
| **C. Counter + row lock + DB constraints (chosen)** | Lock category row `FOR UPDATE`, check duplicate and quota, insert ticket, increment `reserved_count` using both the stored counter and database checks `CHECK` + `UNIQUE (participant_id, event_id)` | Constant-size quota check, single lock per category, database invariants hold even if application logic changes | Counter is denormalized data; it must be maintained in the same transaction |

### Implementation

Constraints present in the schema and in `backend/alembic/versions/0001_initial_schema.py`:

- `tickets`: `UNIQUE (participant_id, event_id)` (`participant_event`) → one ticket per participant per event.
- `tickets`: `UNIQUE (token_id)` → unique per-ticket QR identifier.
- `tickets`: composite foreign key `(category_id, event_id)` → `ticket_categories (id, event_id)` → a category cannot be used for another event.
- `ticket_categories`: `CHECK (quota >= 0)`, `CHECK (reserved_count >= 0)`, `CHECK (reserved_count <= quota)` (`reserved_lte_quota`) → database-level anti-overbooking.
- `tickets`: `CHECK (status IN ('VALID', 'USED'))` and `CHECK` tying `status = 'USED'` to `used_at IS NOT NULL` and `status = 'VALID'` to `used_at IS NULL`.

Reservation flow in `backend/app/services/reservation_service.py`:

1. Verify the event exists (404 otherwise).
2. `SELECT * FROM ticket_categories WHERE id = :category_id FOR UPDATE` — locks the category row for the transaction.
3. Check the category exists and belongs to the requested event (404 otherwise).
4. Check for an existing ticket for `(participant_id, event_id)` (409 otherwise).
5. Check `reserved_count < quota` (409 otherwise).
6. Insert the `VALID` ticket with a random `token_id`, increment `reserved_count`, flush and commit once.
7. Any `IntegrityError` is rolled back and mapped to HTTP 409; the endpoint never returns 500 for a lost race.

Quota updates (`PATCH /events/{id}/categories/{cid}`) also lock the category row with `FOR UPDATE` and reject lowering the quota below the current `reserved_count` (409).

### Verification
`backend/tests/test_reservations_pg.py` includes `test_concurrent_last_seat_reservation`: 10 concurrent threads race for the last seat and exactly one request returns 201 while nine return 409, with no 500s and the category quota respected. The suite passes locally on PostgreSQL 16 (8 reservation tests including concurrency).

## 2. External Integration and Performance — Open-Meteo Weather

### Decision
Call **Open-Meteo** (`https://api.open-meteo.com/v1/forecast`, no API key) only for eligible events, with a **4-second timeout**, a **thread-safe in-memory TTL cache (600 seconds by default)** and **graceful fallback** when the API is slow or unavailable.

### Context
The brief requires showing a weather forecast on an event page when the event is outdoors and takes place within the next 7 days. Weather must never block or break ticketing.

### Considered Options

| Option | Mechanism | Pros | Cons |
|---|---|---|---|
| **A. Call on every page load** | Direct `httpx` request each time | Always fresh, simple | Slow/failing public API affects page latency; unnecessary traffic |
| **B. TTL cache + timeout + fallback (chosen)** | In-memory cache keyed by coordinates/date, 4 s timeout, neutral fallback | Fast repeat views, protected against upstream failures, no extra infrastructure | Per-process cache is lost on restart and not shared across instances |
| **C. No integration** | Omit weather | No external dependency | Fails project requirement |

### Implementation
- **Eligibility (pure function):** `is_weather_eligible(event, now)` requires `is_outdoor = True`, non-null latitude and longitude, and `now <= starts_at <= now + 7 days`. Ineligible events return `eligible=false, available=false` with a reason and make no HTTP call.
- **Cache key:** `(round(latitude, 4), round(longitude, 4), target_date_iso)` on the event's UTC start date. Cache entries are stored with a monotonic expiry time and protected by `threading.Lock`.
- **Timeout:** `WEATHER_TIMEOUT_SECONDS`, default `4.0` seconds.
- **Fallback:** timeout, HTTP error or malformed upstream payload returns `eligible=true, available=false, message="Weather forecast unavailable"`; ticket booking and the rest of the event page are unaffected.
- **Response contract:** `eligible`, `available`, `cached`, `message`, and optional `forecast` (`date`, min/max temperature, precipitation probability, max wind, WMO code, human-readable condition). No Redis or background refresh worker is used.

### Verification
`backend/tests/test_weather_unit.py` (6 tests) uses `httpx.MockTransport` and covers indoor events, events beyond 7 days, missing coordinates/past events, cache hits making a single external call, timeout fallback and upstream error/malformed payload fallback — all without hitting the real network.

## 3. Security and Deployment

### Decision
Use **HMAC-SHA256 signed QR tokens with a backend-only secret (`QR_HMAC_SECRET`)**; use **Argon2id** for passwords and **HS256 JWT** for sessions; deploy the SPA on **Vercel**, the API on **Render** and PostgreSQL on **Neon**.

### Context
The QR token must be cryptographically signed to prevent forged passes, the signing secret must never reach the browser or repository, and the scanner must not trust token contents for authorization or ticket status.

### QR Token Design (implemented in `backend/app/services/qr_service.py`)

Payload (version 1):

```json
{"event_id":1,"issued_at":"2026-12-22T10:00:00+00:00","jti":"<ticket.token_id>","ticket_id":42,"version":1}
```

- `payload_b64 = base64url(compact_sorted_JSON(payload))` (padding removed)
- `signature_b64 = base64url(HMAC-SHA256(QR_HMAC_SECRET, payload_b64))`
- Token = `payload_b64 + "." + signature_b64` (deterministic for a given ticket row)

Verification (`POST /scan/validate`):

1. Split on `.`; malformed structure raises `MALFORMED_TOKEN` (HTTP 422).
2. Recompute `HMAC-SHA256` over `payload_b64` and compare with `hmac.compare_digest` → `INVALID_SIGNATURE` (422) on mismatch.
3. Base64url-decode and parse JSON; require `ticket_id`, `event_id`, `jti`, `issued_at`, `version` with the right types → `MALFORMED_TOKEN` / `UNSUPPORTED_VERSION` (422).
4. Load the real ticket row from PostgreSQL; verify `ticket.token_id == jti` (constant-time) and `ticket.event_id == payload["event_id"]`.
5. Require the scanner to be an `ORGANIZER` whose `club_id` owns the event's club → `WRONG_CLUB` (403); optional `event_id` mismatch → `WRONG_EVENT` (409).
6. Atomically consume the ticket:
   `UPDATE tickets SET status='USED', used_at=now(), scanned_by=:uid WHERE id=:id AND status='VALID' RETURNING used_at`.
   One row updated → 200 `ACCEPTED`; zero rows → `409 ALREADY_USED` with `"Already scanned at HH:MM"` and the original server `used_at`.

The secret is read from `QR_HMAC_SECRET`, which is required to be non-default when `ENVIRONMENT=production`; only the backend signs and verifies tokens.

### Authentication and Authorization
- **Passwords:** Argon2id via `pwdlib[argon2]`.
- **JWT:** HS256 signed with `JWT_SECRET_KEY`; payload `{sub, role, club_id, type, iat, exp}`; TTL `ACCESS_TOKEN_EXPIRE_MINUTES` (default 60). `/auth/token` is a hidden OAuth2 form endpoint for Swagger Authorize.
- **RBAC:** `PARTICIPANT` (register/reserve/view own tickets), `ORGANIZER` (own club events, categories, attendee list, scanner, club dashboard), `ADMIN` (read-only all-clubs and per-event dashboards). Ownership checks run inside services (`assert_club_ownership`, `assert_event_owner`).
- **Registration** always creates a `PARTICIPANT`; role escalation is not possible through the public API.

### Considered Options for QR signing

| Option | Mechanism | Pros | Cons |
|---|---|---|---|
| **A. HMAC-SHA256 with backend env secret (chosen)** | Symmetric HMAC, verified only by the backend | Simple, fast, secret stays server-side, detects tampering | Secret must be protected in deployment env vars |
| **B. Asymmetric signature (JWT/public key)** | Server signs with private key | Public verification possible | Overkill: the scanner is server-side; extra key management |
| **C. Unsigned/random token** | Opaque DB lookup only | Simple | No cryptographic tampering detection; fails brief requirement |

### Deployment
Managed free tiers, no Dockerfile:

```text
Browser (React + Vite SPA on Vercel)
   │ HTTPS REST + Bearer JWT
   ▼
FastAPI + Uvicorn on Render
   ├── In-process weather TTL cache
   ├── PostgreSQL 16 on Neon (TLS, psycopg 3) — FOR UPDATE transactions
   └── HTTPS → Open-Meteo API (4 s timeout, no key)
```

Production requirements: `DATABASE_URL` (Neon unpooled), `JWT_SECRET_KEY`, `QR_HMAC_SECRET`, explicit `CORS_ORIGINS` including the Vercel URL, `ENVIRONMENT=production`; `VITE_API_BASE_URL` is set on Vercel at build time and no server secret is exposed there. Render's build command runs `pip install -r requirements.txt && alembic upgrade head`, then `seed.py` loads demo data once. See `docs/DEPLOYMENT.md` and the Mermaid deployment diagram in `docs/uml/deployment.md`.

## 4. Frontend Content Ownership and the Mock/Live Facade

### Decision
Club **presentation content** (taglines, about/mission text, team members, photo galleries, social links) lives in the frontend (`frontend/src/content/clubs.js`, photos under `frontend/public/assets/clubs/`), sourced from the official clubs document. The backend `clubs` table stores only identity data (`name`, `slug`, `description`, `color`). All pages reach data through one facade (`frontend/src/services/api.js`, wrapped by typed `eventsApi`/`dashboardApi`/`scanApi`/`authApi`) that switches between the live API (`apiClient.ts`) and an in-browser mock (`services/mock/`) via `VITE_USE_MOCK`. `USE_MOCK` defaults to `true` unless the variable is exactly `"false"`.

### Context
Club copy and photos change for presentation reasons (Welcome Day, new galleries) without any schema/API change, while events, quotas and counts must always be live. The mock exists so the UI (including the finance widgets, which have no backend endpoints yet) can be demoed and developed without a running server.

### Considered Options

| Option | Mechanism | Pros | Cons |
|---|---|---|---|
| **A. All club data in the API/DB (rejected)** | Extend `clubs` table and add admin CRUD | Single source of truth | Schema change + auth/CRUD surface for content that rarely changes; blocks photo-heavy pages on API work |
| **B. Frontend content layer + API for data (chosen)** | Static `clubs.js` merged by slug with live `GET /clubs` and `GET /events` | Showcase pages ship independently; counts stay truthful; zero backend risk | Two club descriptions exist (DB `description`/`color` vs frontend copy) and must be kept roughly aligned |
| **C. Mock-only frontend (rejected)** | Pages talk only to `mockApi.js` | Works offline | No real reservations, QR or concurrency behaviour |

### Consequences
- Live mode requires `VITE_USE_MOCK=false` (set in `frontend/.env.example` and `frontend/.env.production`); forgetting it silently runs the mock — documented as a troubleshooting item in `docs/DEPLOYMENT.md`.
- Finance widgets (`/events/{id}/budget`, `/events/{id}/expenses`, DZD integer strings) exist only in the mock; the live dashboard shows participation counts with zero finance defaults. A future backend finance API is tracked in `docs/KANBAN.md` backlog.
- The full layering is drawn in `docs/uml/component_diagram.md`.

## Summary of Choices

| Decision | Choice | Key Justification |
|---|---|---|
| **Reservation concurrency** | Row lock on category + `reserved_count` + `CHECK` + `UNIQUE (participant_id, event_id)` | Zero overbooking and no duplicate tickets, verified by concurrency test on real PostgreSQL |
| **Weather integration** | Open-Meteo + eligibility gate + 4 s timeout + in-memory TTL cache + fallback | Meets brief without risking page availability |
| **QR security** | HMAC-SHA256 `payload.signature` with backend-only secret + DB cross-check + atomic update | Anti-forgery and anti-replay, constant-time verification |
| **Deployment** | Vercel (frontend) + Render (API) + Neon (PostgreSQL) | Free tier, environment-variable secrets, simple CI/CD |
| **Club content / mock facade** | Static club copy+photos in `frontend/src/content/clubs.js`; one `api.js` facade switching live API vs in-browser mock | Presentation changes without migrations; UI demoable offline; live data always from the API | DB and frontend club descriptions can drift; mock must be explicitly disabled (`VITE_USE_MOCK=false`) in production |
