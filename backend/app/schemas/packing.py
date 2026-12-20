"""Packing item schemas."""

from typing import Optional
from pydantic import BaseModel, Field


class PackingItemCreateRequest(BaseModel):
    item_name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=80)
    reason: Optional[str] = Field(default=None, max_length=250)
    quantity: int = Field(default=1, ge=1, le=100)


class PackingItemUpdateRequest(BaseModel):
    item_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    category: Optional[str] = Field(default=None, min_length=1, max_length=80)
    reason: Optional[str] = Field(default=None, max_length=250)
    quantity: Optional[int] = Field(default=None, ge=1, le=100)
    is_completed: Optional[bool] = None
