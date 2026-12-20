"""Itinerary and activity schemas."""

from decimal import Decimal
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ItineraryDayCreateRequest(BaseModel):
    day_number: int = Field(..., ge=1, le=60)
    travel_date: str
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    currency: str = Field(default="INR", min_length=3, max_length=5)


class ItineraryReviseRequest(BaseModel):
    day_number: int = Field(..., ge=1, le=60)
    change_reason: str = Field(..., min_length=1, max_length=200)
    proposed_title: Optional[str] = None
    proposed_description: Optional[str] = None
    new_activities: List[Dict[str, Any]] = Field(default_factory=list)
    replaced_activity_ids: List[str] = Field(default_factory=list)
    approved: bool = Field(
        default=False,
        description="Must be true to persist the revised itinerary.",
    )


class ActivityCreateRequest(BaseModel):
    day_number: int = Field(..., ge=1, le=60)
    title: str = Field(..., min_length=1, max_length=200)
    category: str = Field(default="SIGHTSEEING")
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location: Optional[str] = None
    estimated_cost: Decimal = Field(default=Decimal("0"), ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=5)
    weather_suitability: Optional[str] = "ALL_WEATHER"
    notes: Optional[str] = None


class ActivityUpdateRequest(BaseModel):
    day_number: Optional[int] = Field(default=None, ge=1, le=60)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    category: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location: Optional[str] = None
    estimated_cost: Optional[Decimal] = Field(default=None, ge=0)
    weather_suitability: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class ActivityReorderRequest(BaseModel):
    day_number: int = Field(..., ge=1, le=60)
    ordered_activity_ids: List[str] = Field(..., min_length=1)
