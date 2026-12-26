# EventCheck — Component Diagram: Code Architecture

Every box below is a real package or file group in this repository. The
frontend has one subtlety worth drawing: pages never call `fetch` directly —
they go through typed wrappers (`eventsApi.ts`, `dashboardApi.ts`,
`scanApi.ts`, `authApi.ts`) that delegate to the unified facade in
`services/api.js`, which switches between the live API (`apiClient.ts`) and
the in-browser mock (`services/mock/mockApi.js`) based on `VITE_USE_MOCK`.

```mermaid
flowchart TB
  subgraph Frontend["frontend/ — React 18 + TypeScript + Vite SPA"]
    Pages["pages/ (12)<br/>Landing, Login, Register, EventsList,<br/>EventDetails, Clubs, ClubDetail,<br/>MyTickets, OrganizerDashboard,<br/>Scanner, Dashboard, AdminClubs"]
    Components["components/<br/>Layout, PublicNavbar, SiteFooter,<br/>RouteGuards, charts/, landing/,<br/>ticket pass, splash and effects"]
    Context["context/<br/>AuthContext, ThemeContext"]
    Content["content/clubs.js<br/>club taglines, teams,<br/>galleries, socials (static)"]
    Wrappers["services/ typed wrappers<br/>eventsApi, dashboardApi,<br/>scanApi, authApi"]
    Facade["services/api.js — facade<br/>USE_MOCK switch<br/>plus live dashboard adapters"]
    ApiClient["services/apiClient.ts<br/>fetch, Bearer JWT,<br/>error parsing, cold-start detection"]
    Mock["services/mock/<br/>mockApi.js + mockData.js<br/>in-browser demo incl. finance"]
    Theme["theme/, utils/, types/<br/>colors, calendar, passArt, api types"]
  end

  subgraph Backend["backend/ — FastAPI + SQLAlchemy 2.0"]
    Routes["app/routes/ (thin routers)<br/>auth, events (clubs/events/me),<br/>scan (tickets/scan), weather, dashboard"]
    Services["app/services/<br/>auth, event, reservation,<br/>qr, scan, weather, dashboard"]
    CoreSvc["app/core/<br/>config, database, security<br/>Argon2id + JWT, permissions/RBAC"]
    Models["app/models/ + app/schemas/<br/>Club, User, Event,<br/>TicketCategory, Ticket; Pydantic"]
    Alembic["alembic/ 0001_initial_schema<br/>+ seed.py demo data"]
  end

  subgraph DataExt["Data and external services"]
    Postgres[("PostgreSQL 16<br/>Neon in production")]
    OpenMeteo["Open-Meteo forecast API<br/>no key, eligibility-gated"]
    Cache["In-memory weather cache<br/>thread lock, 600 s TTL"]
  end

  subgraph Platform["Platform"]
    CI["GitHub Actions CI<br/>backend pytest on PostgreSQL 16<br/>frontend lint, format, build"]
  end

  Pages --> Components
  Pages --> Context
  Pages --> Content
  Pages --> Wrappers
  Wrappers --> Facade
  Facade --> ApiClient
  Facade -.->|"VITE_USE_MOCK not false"| Mock
  Facade --> Theme
  Pages --> Theme

  ApiClient -->|"HTTPS REST + JWT"| Routes
  Routes --> Services
  Services --> CoreSvc
  Services --> Models
  Models --> Postgres
  Alembic --> Postgres
  Services -.->|"weather only, on cache miss"| Cache
  Cache -.->|"cache miss"| OpenMeteo
  Platform -.->|"verifies every push/PR"| Frontend
  Platform -.->|"verifies every push/PR"| Backend
```

Reading the flow:

- **Live mode** (`VITE_USE_MOCK=false`, set in
  `frontend/.env.production`): facade → `apiClient` → Render →
  routes → services → PostgreSQL.
- **Mock mode** (the default when `VITE_USE_MOCK` is unset — see
  `frontend/src/services/api.js`): the same pages run entirely against
  `mockApi.js` in the browser. This is the only mode where the finance
  endpoints (`/events/{id}/budget`, `/events/{id}/expenses`) exist.
- Backend layering is strict: routers own HTTP only, services own
  transactions and authorization checks, models/schemas own data shape.
