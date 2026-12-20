"""User profile and preferences routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import (
    AuthenticatedUser,
    ensure_user_matches,
    get_current_user,
)
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.user import UserPreferencesUpdate, UserProfileUpdate
from backend.app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["Users"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> UserService:
    return UserService(repo=repo)


@router.get("")
def list_users(
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: UserService = Depends(_service),
):
    return svc.list_users_for_caller(caller.user_id)


@router.get("/{user_id}")
def get_user(
    user_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: UserService = Depends(_service),
):
    ensure_user_matches(caller, user_id)
    return svc.get_profile_and_preferences(user_id)


@router.patch("/{user_id}/profile")
def update_profile(
    user_id: str,
    payload: UserProfileUpdate,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: UserService = Depends(_service),
):
    ensure_user_matches(caller, user_id)
    return svc.update_profile(user_id, payload)


@router.patch("/{user_id}/preferences")
def update_preferences(
    user_id: str,
    payload: UserPreferencesUpdate,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: UserService = Depends(_service),
):
    ensure_user_matches(caller, user_id)
    return svc.update_preferences(user_id, payload)
