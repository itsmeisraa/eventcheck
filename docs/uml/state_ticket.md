# EventCheck — State Machine Diagram: Ticket Lifecycle (`VALID` → `USED`)

```mermaid
stateDiagram-v2
  [*] --> VALID : reserve_ticket() commits<br/>[quota available and no prior ticket]

  VALID --> USED : POST /scan/validate<br/>[valid HMAC, owning organizer, atomic UPDATE affects 1 row]

  USED --> USED : POST /scan/validate<br/>[already used: 409 ALREADY_USED<br/>with original server used_at]

  VALID --> VALID : POST /scan/validate rejected<br/>[invalid HMAC: 422, wrong club: 403,<br/>wrong event: 409]

  USED --> [*]
```

Enforcement in code and schema (`backend/app/models/ticket.py`,
`backend/app/services/scan_service.py`):

- Tickets are created only by a successful reservation — there is no
  cancel/delete endpoint, so `USED` is terminal (no transition leaves it).
- A rejected scan never mutates the row: `used_at` and `scanned_by` stay NULL
  for `VALID`, and stay at the original values for `USED`.
- The database backs the machine with `CHECK (status IN ('VALID', 'USED'))`
  and a consistency check tying `USED` to a non-null `used_at` and `VALID` to
  a null `used_at`.
- The check-in itself is one conditional update
  (`UPDATE ... WHERE status = 'VALID'`), so the `VALID -> USED` edge can be
  taken by exactly one scan even under a double-scan race.
