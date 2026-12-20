"""Pydantic schemas for Open-Meteo weather forecasts."""

from pydantic import BaseModel


class WeatherForecast(BaseModel):
    date: str
    temperature_max_c: float
    temperature_min_c: float
    precipitation_probability_pct: int | None = None
    wind_speed_max_kmh: float | None = None
    weather_code: int | None = None
    condition: str


class WeatherResponse(BaseModel):
    eligible: bool
    available: bool
    cached: bool = False
    message: str
    forecast: WeatherForecast | None = None
