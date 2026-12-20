"""Weather simulation schemas."""

from decimal import Decimal
from typing import Any, Dict, List
from pydantic import BaseModel, Field


class SimulationCreateRequest(BaseModel):
    scenario_name: str = Field(..., min_length=1, max_length=160)
    scenario_type: str = Field(..., min_length=1, max_length=80)
    original_weather: Dict[str, Any] = Field(default_factory=dict)
    simulated_weather: Dict[str, Any] = Field(default_factory=dict)
    affected_activities: List[Dict[str, Any]] = Field(default_factory=list)
    suggested_alternatives: List[Dict[str, Any]] = Field(default_factory=list)
    revised_itinerary: List[Dict[str, Any]] = Field(default_factory=list)
    original_budget: Decimal = Field(default=Decimal("0"), ge=0)
    revised_budget: Decimal = Field(default=Decimal("0"), ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=5)
