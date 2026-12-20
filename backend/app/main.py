"""ClubFund FastAPI application entrypoint."""

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.routes import auth, weather
from app.routes.events import clubs_router, events_router, me_router
from app.routes.finance import event_finance_router, insights_router
from app.routes.scan import scan_router, tickets_router

settings = get_settings()

app = FastAPI(
    title="ClubFund API",
    description=(
        "ESTIN EventCheck (Project 7) + Club Finance Dashboard API. "
        "Free events with atomic quota-limited reservations, HMAC-signed QR check-in, "
        "Open-Meteo weather forecasts, and Decimal-accurate club finance tracking (DZD)."
    ),
    version="0.6.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """Liveness and database readiness probe."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "service": "clubfund-api", "database": "connected"}


app.include_router(auth.router)
app.include_router(clubs_router)
app.include_router(events_router)
app.include_router(me_router)
app.include_router(tickets_router)
app.include_router(scan_router)
app.include_router(weather.router)
app.include_router(event_finance_router)
app.include_router(insights_router)
