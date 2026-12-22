"""Configuration & environment variables for EventCheck."""

from pydantic import BaseSettings, Field, SecretStr


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = Field(
        env="DATABASE_URL",
        default="postgresql+psycopg://eventtracker:changeme@localhost:5432/eventchecker",
    )

    # Security – never commit the real secret to Git!
    JWT_SECRET_KEY: SecretStr = Field(
        env="JWT_SECRET_KEY",
        default="replace-with-strong-random-jwt-secret",
    )
    QR_HMAC_SECRET: SecretStr = Field(
        env="QR_HMAC_SECRET",
        default="replace-with-strong-random-hmac-secret",
    )

    # Auth
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # CORS – override in production (.env)
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


get_settings = Settings  # simple import‑alias used by the app