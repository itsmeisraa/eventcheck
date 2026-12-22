# EventCheck — Sequence Diagram: QR Scan, HMAC Verification & Atomic Check-In

```mermaid
sequenceDiagram
  autonumber
  actor Officer as Club Officer (Scanner)
  participant UI as ScannerPage (React)
  participant API as FastAPI /scan/validate
  participant QR as qr_service.verify_token
  participant DB as PostgreSQL

  Officer->>UI: Scan QR or submit manual token
  UI->>UI: Set busy / block double-submit
  UI->>API: POST /scan/validate {token, event_id?} + Bearer JWT
  API->>QR: Verify HMAC-SHA256 via hmac.compare_digest()

  alt Malformed token, bad signature, or unsupported version
    QR-->>API: QRTokenError
    API-->>UI: 422 MALFORMED_TOKEN / INVALID_SIGNATURE / UNSUPPORTED_VERSION
    UI-->>Officer: Red alert card
  else Valid signature
    QR-->>API: payload {ticket_id, event_id, jti, issued_at, version}
    API->>DB: SELECT Ticket + Event + Category + Participant
    API->>API: Re-check payload jti and event_id against DB row
    alt Ticket not found
      API-->>UI: 404 TICKET_NOT_FOUND
    else Organizer club_id != Event club_id
      API-->>UI: 403 WRONG_CLUB
    else Selected event_id != Ticket event_id
      API-->>UI: 409 WRONG_EVENT
    else Authorized
      API->>DB: UPDATE tickets SET status='USED', used_at=now(), scanned_by=:uid WHERE id=:id AND status='VALID' RETURNING used_at
      alt 1 row updated
        DB-->>API: used_at (server timestamp)
        API->>DB: COMMIT (db.commit())
        API-->>UI: 200 ACCEPTED + used_at
        UI-->>Officer: Green "Check-in confirmed"
      else 0 rows updated (already used)
        DB-->>API: None
        API->>DB: ROLLBACK then SELECT used_at FROM tickets WHERE id=:id
        API-->>UI: 409 ALREADY_USED ("Already scanned at HH:MM" + original used_at)
        UI-->>Officer: Amber "Already used"
      end
    end
  end
  UI->>UI: Release busy state
```
