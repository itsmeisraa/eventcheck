# EventCheck — Class Diagram (Domain & Database Model)

```mermaid
classDiagram
  class Club {
    +int id
    +str name
    +str slug
    +str description
    +str color
    +datetime created_at
  }

  class User {
    +int id
    +str full_name
    +str email
    +str hashed_password
    +UserRole role
    +Optional~int~ club_id
    +datetime created_at
  }

  class Event {
    +int id
    +int club_id
    +Optional~int~ created_by
    +str title
    +str description
    +EventType event_type
    +str venue
    +datetime starts_at
    +Optional~datetime~ ends_at
    +bool is_outdoor
    +Optional~float~ latitude
    +Optional~float~ longitude
    +datetime created_at
  }

  class TicketCategory {
    +int id
    +int event_id
    +str name
    +int quota
    +int reserved_count
    +datetime created_at
    +remaining() int
  }

  class Ticket {
    +int id
    +int event_id
    +int category_id
    +int participant_id
    +str token_id
    +TicketStatus status
    +datetime issued_at
    +Optional~datetime~ used_at
    +Optional~int~ scanned_by
  }

  class UserRole {
    <<enumeration>>
    PARTICIPANT
    ORGANIZER
    ADMIN
  }

  class EventType {
    <<enumeration>>
    HACKATHON
    CTF
    DATATHON
    TRIP
    HIKE
    OTHER
  }

  class TicketStatus {
    <<enumeration>>
    VALID
    USED
  }

  Club "1" --> "0..*" User : organizers (club_id, ORGANIZER only)
  Club "1" --> "0..*" Event : hosts
  User "0..1" --> "0..*" Event : creates (created_by, nullable, SET NULL)
  Event "1" --> "0..*" TicketCategory : defines
  Event "1" --> "0..*" Ticket : issues
  TicketCategory "1" --> "0..*" Ticket : categorizes
  User "1" --> "0..*" Ticket : reserves (participant_id)
  User "0..1" --> "0..*" Ticket : scans (scanned_by, nullable, SET NULL)
  User --> UserRole : has
  Event --> EventType : has
  Ticket --> TicketStatus : has
```

Key database constraints:

- `ticket_categories`: `UNIQUE (event_id, name)`, `UNIQUE (id, event_id)`, `CHECK (quota >= 0)`, `CHECK (reserved_count >= 0)`, `CHECK (reserved_count <= quota)`.
- `tickets`: `UNIQUE (participant_id, event_id)`, `UNIQUE (token_id)`, composite FK `(category_id, event_id) → ticket_categories (id, event_id)`, `CHECK` on `status` and `used_at` consistency.
- `users`: `CHECK` requiring `club_id IS NOT NULL` exactly for `ORGANIZER`.
- `events`: coordinate range/pair checks and `ends_at >= starts_at`.
- `TicketCategory.remaining` is exposed as a computed Pydantic response field `max(quota - reserved_count, 0)` (`backend/app/schemas/events.py:TicketCategoryRead`); `EventRead` likewise computes `total_quota`, `total_reserved` and `total_remaining` from its categories.
- Foreign-key delete behaviour: deleting a club cascades to its events, categories and tickets; deleting a user cascades to their tickets but sets `events.created_by` and `tickets.scanned_by` to NULL.
- This is the domain/database class diagram. For the code-layer architecture (routes → services → core → models, plus the frontend layers) see [component_diagram.md](component_diagram.md).
