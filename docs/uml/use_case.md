# EventCheck — Use Case Diagram

Mermaid has no native use-case shape, so actors are circles and use cases are
stadium nodes inside the system boundary. Every use case maps to a real route
in `frontend/src/App.tsx` and a real endpoint in `backend/app/main.py`.
Anonymous browsing is public: `GET /clubs`, `GET /events`, `GET /events/{id}`
and `GET /events/{id}/weather` require no token.

```mermaid
flowchart LR
  Guest((Guest<br/>visitor))
  Student((Participant<br/>student))
  Officer((Organizer<br/>club officer))
  Admin((Admin<br/>read-only))
  Weather((Open-Meteo<br/>API))

  subgraph System["EventCheck system"]
    UC1(["Register / Login — JWT"])
    UC2(["Browse and filter events<br/>list / grid / calendar"])
    UC3(["View club showcase<br/>/clubs and /clubs/:slug"])
    UC4(["View outdoor weather forecast"])
    UC5(["Reserve free ticket<br/>one per event"])
    UC6(["View / download my QR pass"])
    UC7(["Create event and ticket categories"])
    UC8(["Rename category / adjust quota"])
    UC9(["View event attendee list"])
    UC10(["Scan and validate QR ticket"])
    UC11(["View own-club participation dashboard"])
    UC12(["View all-clubs admin overview"])
    UC13(["View per-event counts by category"])
  end

  Guest --> UC2
  Guest --> UC3
  Guest --> UC4

  Student --> UC1
  Student --> UC2
  Student --> UC3
  Student --> UC4
  Student --> UC5
  Student --> UC6

  Officer --> UC1
  Officer --> UC2
  Officer --> UC7
  Officer --> UC8
  Officer --> UC9
  Officer --> UC10
  Officer --> UC11
  Officer --> UC13

  Admin --> UC1
  Admin --> UC2
  Admin --> UC12
  Admin --> UC13

  UC5 -.->|"include: authenticated PARTICIPANT"| UC1
  UC6 -.->|"include: authenticated user"| UC1
  UC10 -.->|"include: ORGANIZER of the event club"| UC1
  UC4 -->|"HTTPS daily forecast, 4 s timeout"| Weather
```

Notes:

- Registration always creates a `PARTICIPANT` (`backend/app/services/auth_service.py`);
  `ORGANIZER` and `ADMIN` accounts come from `backend/seed.py` only.
- The club showcase text (tagline, about, mission, team, gallery, socials)
  lives in `frontend/src/content/clubs.js`; events and counts on those pages
  always come from the API layer.
- Admins cannot scan: `POST /scan/validate` requires the `ORGANIZER` role and
  the scanner's `club_id` must own the ticket's event (`403 WRONG_CLUB`).
