# EventTracker — State Machine Diagram: Ticket Lifecycle (`VALID` → `USED`)

```mermaid
stateDiagram-v2
  [*] --> VALID : reserve_ticket() commits<br/>[quota available and no prior ticket]

  VALID --> USED : POST /scan/validate<br/>[valid HMAC, owning organizer, atomic UPDATE affects 1 row]

  USED --> USED : POST /scan/validate<br/>[already used: 409 ALREADY_USED<br/>with original server used_at]

  VALID --> VALID : POST /scan/validate rejected<br/>[invalid HMAC: 422, wrong club: 403,<br/>wrong event: 409]

  USED --> [*]
```
