"""User profile and preferences schemas."""

from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    phone: Optional[str] = None
    country: Optional[str] = Field(default=None, min_length=2, max_length=5)
    preferred_currency: Optional[str] = Field(default=None, min_length=3, max_length=5)


class UserPreferencesUpdate(BaseModel):
    preferred_climate: Optional[str] = None
    travel_style: Optional[str] = None
    budget_category: Optional[str] = None
    notification_preferences: Optional[Dict[str, Any]] = None
