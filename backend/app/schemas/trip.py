"""Trip request schemas."""

from datetime import date
from decimal import Decimal
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, model_validator


class TripCreateRequest(BaseModel):
    trip_name: Optional[str] = Field(default=None, max_length=150)
    starting_city: str = Field(..., min_length=1, max_length=120)
    destination_id: str = Field(..., min_length=1)
    start_date: date
    end_date: date
    travellers: int = Field(..., ge=1, le=50)
    total_budget: Decimal = Field(..., ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=5)
    interests: List[str] = Field(default_factory=list)
    trip_status: str = Field(default="PLANNED")

    @model_validator(mode="after")
    def validate_dates(self) -> "TripCreateRequest":
        if self.end_date < self.start_date:
            raise ValueError("end_date cannot be before start_date.")
        return self


class TripUpdateRequest(BaseModel):
    expected_item_version: int = Field(..., ge=1)
    updates: Dict[str, Any]
