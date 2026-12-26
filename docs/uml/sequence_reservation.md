# EventCheck — Sequence Diagram: Atomic Ticket Reservation

Companion to [activity_reservation.md](activity_reservation.md). Participants
are the real classes in `frontend/src/pages/EventDetailsPage.tsx`,
`backend/app/routes/events.py` and
`backend/app/services/reservation_service.py`.

```mermaid
sequenceDiagram
  autonumber
  actor Student
  participant UI as EventDetailsPage (React)
  participant API as Reservations endpoint
  participant Svc as reservation_service
  participant DB as PostgreSQL

  Student->>UI: Pick a ticket category and click Reserve
  UI->>API: POST /events/id/reservations with category_id and Bearer JWT
  API->>Svc: reserve_ticket(event_id, category_id, participant)
  Svc->>DB: SELECT event id (existence check)
  alt Event missing
    DB-->>Svc: no row
    Svc-->>API: 404 Event not found
  else Event exists
    Svc->>DB: SELECT ticket_categories row FOR UPDATE (row lock held)
    alt Category missing or belongs to another event
      Svc-->>API: 404 Ticket category not found / does not belong
    else Category locked
      Svc->>DB: SELECT ticket where participant_id and event_id match
      alt Duplicate ticket exists
        Svc-->>API: 409 You already have a ticket for this event
      else No duplicate
        alt reserved_count reached quota
          Svc-->>API: 409 This ticket category is full
        else Seat available
          Svc->>DB: INSERT VALID ticket with random token_id and increment reserved_count
          alt Flush or commit raises IntegrityError
            Svc->>DB: ROLLBACK
            Svc-->>API: 409 mapped conflict detail (never 500)
          else Commit succeeds
            Svc->>DB: COMMIT (single transaction)
            Svc->>Svc: Load ticket and sign QR with qr_service.create_token
            Svc-->>API: TicketRead with qr_token
            API-->>UI: 201 Created
            UI-->>Student: Success state, pass available in My Tickets
          end
        end
      end
    end
  end
```

What keeps this safe under concurrency:

- The `FOR UPDATE` lock on the category row serializes every reservation for
  that category, so the quota check and the counter increment are atomic.
- The database backstops it: `UNIQUE (participant_id, event_id)` and
  `CHECK (reserved_count <= quota)` reject anything the checks miss, and the
  `IntegrityError` is mapped to 409 instead of leaking a 500.
- Proven by a real PostgreSQL test: 10 threads race for the last seat and
  exactly one gets 201 (`backend/tests/test_reservations_pg.py`).
