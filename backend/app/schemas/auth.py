"""Authentication request and response schemas."""

from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: Optional[str] = Field(default=None, min_length=8)
    country: str = Field(default="IN", min_length=2, max_length=5)
    preferred_currency: str = Field(default="INR", min_length=3, max_length=5)
    phone: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ConfirmForgotPasswordRequest(BaseModel):
    email: EmailStr
    confirmation_code: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8)
