"""Activity routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.itinerary import (
    ActivityCreateRequest,
    ActivityReorderRequest,
    ActivityUpdateRequest,
)
from backend.app.services.itinerary_service import ItineraryService

router = APIRouter(prefix="/trips/{trip_id}/activities", tags=["Activities"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> ItineraryService:
    return ItineraryService(repo=repo)


@router.post("")
def add_activity(
    trip_id: str,
    payload: ActivityCreateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: ItineraryService = Depends(_service),
):
    return svc.add_activity(trip_id, caller.user_id, payload)


@router.patch("/{activity_id}")
def update_activity(
    trip_id: str,
    activity_id: str,
    payload: ActivityUpdateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: ItineraryService = Depends(_service),
):
    return svc.update_activity(trip_id, activity_id, caller.user_id, payload)


@router.delete("/{activity_id}")
def delete_activity(
    trip_id: str,
    activity_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: ItineraryService = Depends(_service),
):
    return svc.delete_activity(trip_id, activity_id, caller.user_id)


@router.post("/reorder")
def reorder_activities(
    trip_id: str,
    payload: ActivityReorderRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: ItineraryService = Depends(_service),
):
    return svc.reorder_activities(trip_id, caller.user_id, payload)
