"""Weather snapshot and forecast schemas."""

from typing import Optional
from pydantic import BaseModel, Field


class WeatherSnapshotRequest(BaseModel):
    forecast_date: str = Field(..., min_length=10, max_length=10)
    temperature: Optional[float] = None
    feels_like: Optional[float] = None
    precipitation_probability: Optional[float] = Field(default=None, ge=0, le=100)
    wind_speed: Optional[float] = Field(default=None, ge=0)
    weather_condition: Optional[str] = None
    source: Optional[str] = None
    source_ref: Optional[str] = None
    is_decision_snapshot: bool = False
    fetch_live: bool = False
