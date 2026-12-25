"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/.env, resolved from this file's location - NOT from the current
# working directory, so `python backend/seed.py`, `uvicorn ...` and
# `alembic ...` find the same configuration from any directory.
BACKEND_DIR = Path(__file__).resolve().parents[2]

DEV_JWT_SECRET = "dev-only-jwt-secret-change-in-production"
DEV_QR_SECRET = "dev-only-qr-hmac-secret-change-in-production"


def normalize_database_url(url: str) -> str:
    """Ensure Render/Neon/Supabase postgres:// URLs use SQLAlchemy psycopg v3 driver."""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://") and "+psycopg" not in url and "+asyncpg" not in url:
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    database_url: str = "postgresql+psycopg://eventcheck:changeme@localhost:5432/eventcheck"
    test_database_url: str | None = None

    jwt_secret_key: str = DEV_JWT_SECRET
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    qr_hmac_secret: str = DEV_QR_SECRET

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    weather_timeout_seconds: float = 4.0
    weather_cache_ttl_seconds: int = 600

    environment: str = "development"
    log_level: str = "INFO"

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_db_url(cls, value: str) -> str:
        return normalize_database_url(value)

    @model_validator(mode="after")
    def _reject_insecure_production_settings(self) -> "Settings":
        if self.environment.strip().lower() in {"production", "prod"}:
            if self.jwt_secret_key == DEV_JWT_SECRET or self.qr_hmac_secret == DEV_QR_SECRET:
                raise ValueError(
                    "JWT_SECRET_KEY and QR_HMAC_SECRET must be strong random values in production"
                )
            if not self.cors_origin_list or "*" in self.cors_origin_list:
                raise ValueError("CORS_ORIGINS must list explicit origins in production")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
