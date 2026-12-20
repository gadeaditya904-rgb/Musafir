"""Packing list routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.packing import PackingItemCreateRequest, PackingItemUpdateRequest
from backend.app.services.packing_service import PackingService

router = APIRouter(prefix="/trips/{trip_id}/packing", tags=["Packing"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> PackingService:
    return PackingService(repo=repo)


@router.get("")
def list_packing(
    trip_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: PackingService = Depends(_service),
):
    return svc.list_packing_items(trip_id, caller.user_id)


@router.post("")
def add_packing_item(
    trip_id: str,
    payload: PackingItemCreateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: PackingService = Depends(_service),
):
    return svc.add_packing_item(trip_id, caller.user_id, payload)


@router.patch("/{item_id}")
def update_packing_item(
    trip_id: str,
    item_id: str,
    payload: PackingItemUpdateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: PackingService = Depends(_service),
):
    return svc.update_packing_item(trip_id, item_id, caller.user_id, payload)


@router.delete("/{item_id}")
def delete_packing_item(
    trip_id: str,
    item_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: PackingService = Depends(_service),
):
    return svc.delete_packing_item(trip_id, item_id, caller.user_id)
