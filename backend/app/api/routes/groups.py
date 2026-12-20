"""Group travel routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.group import (
    GroupCreateRequest,
    GroupMemberAddRequest,
    GroupTripLinkRequest,
)
from backend.app.services.group_service import GroupService

router = APIRouter(prefix="/groups", tags=["Groups"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> GroupService:
    return GroupService(repo=repo)


@router.get("")
def list_groups(
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: GroupService = Depends(_service),
):
    return svc.list_user_groups(caller.user_id)


@router.post("")
def create_group(
    payload: GroupCreateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: GroupService = Depends(_service),
):
    return svc.create_group(caller.user_id, payload)


@router.get("/{group_id}")
def get_group(
    group_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: GroupService = Depends(_service),
):
    return svc.get_group_details(group_id, caller.user_id)


@router.post("/{group_id}/members")
def add_member(
    group_id: str,
    payload: GroupMemberAddRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: GroupService = Depends(_service),
):
    return svc.add_member(group_id, caller.user_id, payload)


@router.delete("/{group_id}/members/{user_id}")
def remove_member(
    group_id: str,
    user_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: GroupService = Depends(_service),
):
    return svc.remove_member(group_id, user_id, caller.user_id)


@router.post("/{group_id}/trips")
def link_trip(
    group_id: str,
    payload: GroupTripLinkRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: GroupService = Depends(_service),
):
    return svc.link_trip(group_id, caller.user_id, payload)
