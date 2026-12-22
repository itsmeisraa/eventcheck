"""EventCheck FastAPI application entrypoint."""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import get_db, engine, Base
from app.routes import auth, events, tickets, scan, weather
from app.models import User

settings = get_settings()

app = FastAPI(
    title="EventCheck API",
    description="Ticketing and QR-code access control for student clubs",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS – will be tightened per deployment
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.CORS_ORIGINS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ------------------------------------------------------------------
# Create DB tables on startup (for demo; in production use Alembic migrations)
# ------------------------------------------------------------------
@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)


# ------------------------------------------------------------------
# Health check
# ------------------------------------------------------------------
@app.get("/health", tags=["health"], include_in_schema=False)
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """Liveness + database readiness probe."""
    try:
        db.execute(select(1))
        return {"status": "ok", "service": "eventcheck-api", "database": "connected"}
    except Exception:
        return {"status": "degraded", "service": "eventcheck-api", "database": "disconnected"}


# ------------------------------------------------------------------
# Router inclusion
# ------------------------------------------------------------------
app.include_router(auth.router,      prefix="/auth",      tags=["auth"])
app.include_router(events.router,    prefix="/events",    tags=["events"])
app.include_router(tickets.router,   prefix="/tickets",   tags=["tickets"])
app.include_router(weather.router, prefix="/events", tags=["events"])