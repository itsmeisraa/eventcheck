# Architecture Decision Record – EventCheck

**Status**: Proposed  
**Date**: 2024  
**Author**: EventCheck Team

## 1. Data Model and Concurrency

### Decision: Counter-based quota with row-level locking (`SELECT ... FOR UPDATE`) + UNIQUE constraint

### Context
The central engineering problem for EventCheck is preventing two fundamental failures:
1. **Overbooking** – a category's quota is exceeded because two concurrent reservations both read "remaining = 1" and both create a ticket.
2. **Duplicate ticketing** – a participant reserves two tickets for the same event.

The CDC explicitly requires "zero overbooking" and "a participant may reserve at most one ticket per event."

### Considered Options
| Option | Mechanism | Pros | Cons |
|--------|-----------|------|------|
| **A. Counter column (`reserved_count`)** on `TicketCategory`, incremented transactionally | `BEGIN; SELECT reserved_count FROM ticket_categories FOR UPDATE; IF reserved_count < quota: INSERT ticket; UPDATE reserved_count += 1; COMMIT;` | • Fast – single row update<br>• Simple to reason about | • Counter can drift if crash occurs between ticket insert and counter update<br>• Requires crash-recovery logic |
| **B. Pure row-locking without counter** | `BEGIN; SELECT COUNT(*) FROM tickets WHERE category_id = X AND status = 'VALID' FOR UPDATE; INSERT ticket; COMMIT;` + `UNIQUE(participant_id, event_id)` | • No drift possible – truth is always in tickets table<br>• Simple schema |• Count query becomes slow under high concurrency<br>• Requires UNIQUE constraint as final safety net |
| **C. Serialization with `SELECT ... FOR UPDATE` + application-level check** (chosen) | Lock category row, check participant hasn't ticket, check quota via count(), insert ticket, commit. Relies on `UNIQUE(participant_id, event_id)` as final protection. | • No separate counter to maintain<br>• Truth always in tickets table<br>• UNIQUE constraint is final safety net<br>• Standard pattern for concurrent transaction safety | • Count query under lock may be slightly slower<br>• Must handle uniqueness violation gracefully |

### Rationale for Choice C
- **No counter drift**: The database is the single source of truth. If the process crashes after inserting a ticket but before committing, the transaction rolls back – no partial state.
- **UNIQUE constraint as safety net**: Even if application logic has a bug, `UNIQUE(participant_id, event_id)` will reject duplicate inserts at the database level.
- **Straightforward SQL**: The pattern `SELECT ... FOR UPDATE` + `INSERT ... ON CONFLICT` (or try/except `IntegrityError`) is well-established and supported by SQLAlchemy.
- **Matches CDC recommendations**: The guide explicitly suggests "a row lock plus a database uniqueness constraint is a robust approach."

### Implementation
```sql
-- Schema constraint
CREATE UNIQUE INDEX uq_participant_event ON tickets (participant_id, event_id);

-- Transaction pattern (Python/SQLAlchemy BEGIN)
db.begin()
category = db.query(TicketCategory).filter_by(id=category_id).with_for_update().first()
# Check quota via count (or stored counter)
existing = db.query(Ticket).filter(
    Ticket.category_id == category.id,
    Ticket.status == "VALID",
).count()
if existing >= category.quota:
    db.rollback()
    raise Exception("Quota full")
# Check one-ticket-per-user
existing_ticket = db.query(Ticket).filter(
    Ticket.participant_id == participant.id,
    Ticket.event_id == event.id,
).first()
if existing_ticket:
    db.rollback()
    raise Exception("Already has ticket")
# Create ticket
new_ticket = Ticket(...)
db.add(new_ticket)
try:
    db.commit()
except IntegrityError:
    db.rollback()
    raise Exception("Duplicate ticket – uniqueness constraint violated")
```

## 2. External Integration and Performance

### Decision: Open-Meteo weather with cache + timeout + graceful degradation

### Context
The project brief requires "Use the free Open-Meteo API (api.open-meteo.com, no API key) to display weather forecasts on an event page when the event is outdoors and takes place within the next 7 days." This is an integration requirement, not a replacement for core ticketing features.

### Considered Options
| Option | Mechanism | Pros | Cons |
|--------|-----------|------|------|
| **A. Direct API call on every page load** | `httpx.get(OPEN_METEO_BASE, params, timeout=5)` | • Simple to implement<br>• Always fresh data | • Unreliable – public API may be slow or fail<br>• Every load adds latency<br>• No caching = unnecessary API calls |
| **B. Background cache + stale-while-revalidate** | Cache forecast for 1 hour; refresh in background | • Fast page loads<br>• Fresh data within 1 hour<br>• Respects API rate limits | • Slightly more complex<br>• Stale data for up to 1 hour |
| **C. No weather integration** | Omit the feature | • Zero external dependency<br>• Zero latency<br>• Not compliant with project brief | • Fails project requirements<br>• Loses 13 points (business constraints and external data) |

### Rationale for Choice B
- **Project compliance**: Meets the explicit integration requirement without violating it.
- **Reliability**: Graceful degradation – if the API is unavailable, the ticket booking and event display continue completely unaffected.
- **Performance**: Page load time is unaffected; weather is shown in a dedicated section that can load after the main content.
- **API etiquette**: Free tier of Open-Meteo has no strict rate limits, but caching is polite and prevents unnecessary calls.

### Implementation
- **Cache key**: `weather:{event_id}` stored in Redis or (for simplicity) in the application's memory with a TTL of 3600 seconds.
- **Cache trigger**: Fetch on first request for an outdoor event within 7 days; subsequent requests use cached value for 1 hour; background refresh begins if cache is older than 30 minutes.
- **Timeout**: 5-second hard timeout on the HTTP client; if the API doesn't respond, return a neutral message.
- **Fallback**: Always show "Weather forecast unavailable" message; ticket booking continues unaffected.
- **Database indexes**: Index `events.is_outdoor` and `events.starts_at` to support the eligibility check `WHERE is_outdoor = TRUE AND starts_at >= NOW() AND starts_at < NOW() + INTERVAL '7 days'`.

### Example Cached Forecast Table (if using Redis)
```redis
KEY: weather:1 ttl:3600 VALUE: {"temperature":22,"condition":"Clear sky","expires":timestamp}
```

## 3. Security and Deployment

### Decision: HMAC-based QR code signing with backend-only secret; Render + Vercel deployment

### Context
EventCheck requires "a cryptographically signed token" in QR codes to prevent fraud. The specification names HMAC/JWT as examples. The secret must never be exposed to the frontend or committed to Git.

### Considered Options
| Option | Mechanism | Pros | Cons |
|--------|-----------|------|------|
| **A. HMAC with env secret** (chosen) | Server signs with `HMAC-SHA256(secret, payload)`; secret from `QR_HMAC_SECRET` env var; frontend never sees secret | • Secret never in frontend JS<br>• Tampering detectable<br>• Standard, well-understood<br>• Works with free hosting (secret in env var) | • Must protect env var in deployment |
| **B. JWT with public key** | Server signs with private key; frontend verifies with public key | • Asymmetric = no secret needed on deployment<br>• More complex key management | • Overkill for this use case<br>• Requires key pair generation and rotation<br>• Frontend still needs to verify, but verification key must be embedded or fetched |
| **C. Simple signed URL** | Server signs a short-lived URL; QR contains URL token | • Simple<br>• URLs can be revoked | • QR contains predictable pattern<br>• Not truly "cryptographically signed" in the HMAC sense<br>• URLs can be guessed/shared |

### Rationale for Choice A
- **Project compliance**: The CDC explicitly discusses HMAC/JWT as examples and requires "Keep the HMAC secret only on the backend in an environment variable such as `QR_HMAC_SECRET`. Never commit it to GitHub or expose it in frontend JavaScript."
- **Free hosting compatibility**: Render and Vercel both support environment variables; secrets are not baked into the build.
- **Simplicity**: HMAC-SHA256 is fast, supported everywhere, and the implementation is straightforward (one-line sign/verify).
- **Security**: The secret never leaves the server; even if the database is compromised, the attacker cannot forge QR tickets without the secret.
- **Threat model**: The primary threat is a participant copying a valid QR code and presenting it at the entrance. HMAC ensures that a copied QR still has a valid signature only if the secret is kept secret.

### Secret Management
- **Local development**: `.env` file (git-ignored) with `QR_HMAC_SECRET=random-32-char-string`
- **Render deployment**: Add as an environment variable in the Render dashboard
- **Vercel deployment**: Add as an environment variable in the project settings
- **Never committed**: `.env` is listed in `.gitignore`; `.env.example` contains placeholder values only

### HMAC Payload Format
```json
{"ticket_id":42,"event_id":1,"jti":"evtcheck-42-1704067200","issued_at":"2024-01-01T00:00:00","version":1}
```

Signature: `HMAC-SHA256(secret, json.dumps(payload, sort_keys=True))`

Output: `base64_url_encode(payload + "|" + signature)`

### Verification
1. Decode Base64 URL → split on `|` → payload + signature
2. Recompute `HMAC-SHA256(secret, payload)`
3. `hmac.compare_digest(computed, received)` (constant-time comparison)
4. If valid → load ticket from DB, check status, proceed with VALID→USED

## Deployment Diagram (Summary)

```
+------------------+       HTTPS       +------------------+
|  Browser / Mobile|  <------------->  |  Render (Backend)|
|  (React + Vite)  |   REST API      |  (FastAPI + SQLAlchemy)|
+------------------+               +------------------+
           |                                   |
           |                                   |
           v                                   v
+------------------+       PostgreSQL   +-------------------+
|  Neon (DB)       |  <------------->  |  Migrations, Seed  |
+------------------+               +-------------------+
           |
           v
+------------------+
|  Vercel (Frontend)|
|  (React + Tailwind)|
+------------------+

+------------------+       External API       +-------------------+
|  Open-Meteo API  |  HTTPS (no key needed) +----------> |  Weather Section  |
+------------------+                      in Frontend UI
```

## Summary of Choices

| Decision | Choice | Key Justification |
|----------|--------|-------------------|
| **Data model concurrency** | Counter-less + UNIQUE constraint + `FOR UPDATE` lock | No drift, simple schema, database as single source of truth, matches CDC recommendation |
| **Weather integration** | Open-Meteo with cache + timeout + graceful degradation | Meets project brief, reliable, doesn't affect core functionality, polite to free API |
| **QR signing** | HMAC-SHA256 with backend-only env secret | Meets CDC security requirement, compatible with free hosting, simple and secure |
| **Deployment** | Render (backend) + Vercel (frontend) + Neon (PostgreSQL) | Free tiers suitable for student project, environment variables for secrets, easy CI/CD |