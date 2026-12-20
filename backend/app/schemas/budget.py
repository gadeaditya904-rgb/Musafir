"""Budget version schemas."""

from decimal import Decimal
from pydantic import BaseModel, Field


class BudgetCreateRequest(BaseModel):
    transport_cost: Decimal = Field(..., ge=0)
    accommodation_cost: Decimal = Field(..., ge=0)
    food_cost: Decimal = Field(..., ge=0)
    activities_cost: Decimal = Field(..., ge=0)
    other_cost: Decimal = Field(..., ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=5)
    price_basis: str = Field(default="ESTIMATE")
    change_reason: str = Field(default="USER_UPDATE", min_length=1, max_length=200)
