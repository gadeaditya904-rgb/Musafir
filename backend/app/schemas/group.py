"""Group travel schemas."""

from pydantic import BaseModel, Field


class GroupCreateRequest(BaseModel):
    group_name: str = Field(..., min_length=1, max_length=120)


class GroupMemberAddRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    membership_role: str = Field(default="MEMBER")


class GroupTripLinkRequest(BaseModel):
    trip_id: str = Field(..., min_length=1)
