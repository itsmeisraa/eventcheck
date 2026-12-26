# EventCheck — UML Diagrams (Mermaid)

All diagrams are written in **Mermaid** and render natively on GitHub
(no PlantUML server needed). Each diagram mirrors the current code — file
references are given in every document so a reviewer can verify a diagram
against the implementation.

| Diagram | File | Mermaid type | What it covers | Source of truth |
|---|---|---|---|---|
| Use case | [use_case.md](use_case.md) | `flowchart` | Guest, Participant, Organizer, Admin and the Open-Meteo actor against every user-facing capability | `frontend/src/App.tsx`, `backend/app/main.py` |
| Class (domain) | [class_diagram.md](class_diagram.md) | `classDiagram` | The 5 tables, 3 enums, cardinalities and every DB constraint | `backend/app/models/`, `backend/alembic/versions/0001_initial_schema.py` |
| Component | [component_diagram.md](component_diagram.md) | `flowchart` | Full code architecture: SPA layers, the mock/live facade, FastAPI routes → services → core → models, PostgreSQL, Open-Meteo, CI | `frontend/src/services/`, `backend/app/` |
| Deployment | [deployment.md](deployment.md) | `flowchart` | Production topology: Vercel, Render, Neon, Open-Meteo, GitHub Actions; cold start | `frontend/vercel.json`, `backend/app/core/config.py`, `docs/DEPLOYMENT.md` |
| Activity — reservation | [activity_reservation.md](activity_reservation.md) | `flowchart` | Reservation decision flow: row lock, duplicate/quota checks, rollback paths, QR signing | `backend/app/services/reservation_service.py` |
| Sequence — reservation | [sequence_reservation.md](sequence_reservation.md) | `sequenceDiagram` | Reserve request end-to-end with every 404/409 branch and the commit point | `backend/app/routes/events.py`, `reservation_service.py` |
| Sequence — QR scan | [sequence_qr_scan.md](sequence_qr_scan.md) | `sequenceDiagram` | HMAC verification, club/event authorization, atomic `VALID → USED` check-in | `backend/app/services/qr_service.py`, `scan_service.py` |
| Sequence — weather | [sequence_weather.md](sequence_weather.md) | `sequenceDiagram` | Eligibility gate, TTL cache hit/miss, Open-Meteo call, graceful fallback | `backend/app/services/weather_service.py` |
| State — ticket | [state_ticket.md](state_ticket.md) | `stateDiagram-v2` | `VALID → USED` lifecycle, rejected-scan self-loops, terminal `USED` | `backend/app/models/ticket.py`, scan service checks |

Suggested reading order for a reviewer: use case → component → class →
deployment, then the three sequences and the ticket state machine for the
concurrency/security behaviour.
