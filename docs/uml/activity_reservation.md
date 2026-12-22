# EventCheck — Activity Diagram: Reservation, Anti-Overbooking & QR Generation

```plantuml
@startuml
title EventCheck — Reservation process: quota check, anti-overbooking, QR generation
start
:Student clicks Reserve;

if (Authenticated as PARTICIPANT?) then (no)
  :401 / 403 rejected;
  stop
else (yes)
  :Begin PostgreSQL transaction;

  if (Event exists?) then (no)
    :ROLLBACK;
    :404 Event not found;
    stop
  else (yes)
    :SELECT ticket_categories row\nWHERE id = :category_id FOR UPDATE;

    if (Category exists and belongs to event?) then (no)
      :ROLLBACK;
      :404 Category mismatch;
      stop
    else (yes)
      if (Existing ticket for participant + event?) then (yes)
        :ROLLBACK;
        :409 Already reserved;
        stop
      else (no)
        if (reserved_count < quota?) then (no)
          :ROLLBACK;
          :409 Quota full;
          stop
        else (yes)
          :Insert VALID ticket with unique token_id;
          :Increment reserved_count by 1;
          :Flush and COMMIT;

          if (Flush/COMMIT raises IntegrityError?) then (yes)
            :ROLLBACK;
            :409 Conflict;
            stop
          else (no)
            :qr_service.create_token()\nHMAC-SHA256 with QR_HMAC_SECRET;
            :201 Created + TicketRead with qr_token;
            stop
          endif
        endif
      endif
    endif
  endif
endif
@enduml
```
