# EventCheck — Activity Diagram: Reservation, Anti-Overbooking and QR Generation

Mermaid `flowchart` equivalent of the former PlantUML activity diagram. The
flow mirrors `backend/app/services/reservation_service.py:reserve_ticket`
step by step, including the transaction boundaries. See also
[sequence_reservation.md](sequence_reservation.md).

```mermaid
flowchart TD
  A["Participant clicks Reserve on EventDetailsPage"] --> B{"Authenticated<br/>as PARTICIPANT?"}
  B -->|"no: 401 / 403"| B1["Rejected — no transaction"]
  B -->|"yes"| C["Begin PostgreSQL transaction"]
  C --> D{"Event exists?"}
  D -->|"no"| D1["ROLLBACK → 404 Event not found"]
  D -->|"yes"| E["SELECT category row<br/>WHERE id = category_id FOR UPDATE"]
  E --> F{"Category exists and<br/>belongs to this event?"}
  F -->|"no"| F1["ROLLBACK → 404 Category mismatch"]
  F -->|"yes"| G{"Existing ticket for<br/>participant + event?"}
  G -->|"yes"| G1["ROLLBACK → 409 Already reserved"]
  G -->|"no"| H{"reserved_count below quota?"}
  H -->|"no"| H1["ROLLBACK → 409 Category full"]
  H -->|"yes"| I["Insert VALID ticket with random token_id<br/>Increment reserved_count by 1<br/>flush"]
  I --> J{"Flush / commit raises<br/>IntegrityError?"}
  J -->|"yes"| J1["ROLLBACK → 409 conflict<br/>mapped detail, never 500"]
  J -->|"no"| K["COMMIT once"]
  K --> L["qr_service.create_token(ticket)<br/>HMAC-SHA256 with QR_HMAC_SECRET"]
  L --> M(["201 Created — TicketRead with qr_token"])
```

Guardrails that make the races safe even if two requests interleave:

- `UNIQUE (participant_id, event_id)` on `tickets` is the last line of defence
  against a duplicate ticket for the same event.
- `CHECK (reserved_count <= quota)` on `ticket_categories` makes overbooking
  impossible at the database level; the row lock means the quota check under
  `FOR UPDATE` already serializes contenders for the last seat.
- Any `IntegrityError` is rolled back and mapped to HTTP 409
  (`backend/app/services/reservation_service.py:_integrity_conflict_detail`).
