"""Authentication routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_cognito_client, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.integrations.cognito import CognitoClient
from backend.app.schemas.auth import (
    ConfirmForgotPasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
)
from backend.app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _service(
    repo: WinterTripRepository = Depends(get_repository),
    cognito: CognitoClient = Depends(get_cognito_client),
) -> AuthService:
    return AuthService(repo=repo, cognito=cognito)


@router.post("/register")
def register(payload: RegisterRequest, svc: AuthService = Depends(_service)):
    return svc.register(payload)


@router.post("/login")
def login(payload: LoginRequest, svc: AuthService = Depends(_service)):
    return svc.login(payload)


@router.post("/logout")
def logout(
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: AuthService = Depends(_service),
):
    return svc.logout(caller.token or "")


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest, svc: AuthService = Depends(_service)
):
    return svc.forgot_password(payload)


@router.post("/confirm-forgot-password")
def confirm_forgot_password(
    payload: ConfirmForgotPasswordRequest, svc: AuthService = Depends(_service)
):
    return svc.confirm_forgot_password(payload)


@router.get("/me")
def get_me(
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: AuthService = Depends(_service),
):
    return svc.get_current_user_bundle(user_id=caller.user_id, email=caller.email)
