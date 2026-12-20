"""Trip CRUD routes."""

from typing import Optional
from fastapi import APIRouter, Depends, Query

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.trip import TripCreateRequest, TripUpdateRequest
from backend.app.services.trip_service import TripService

router = APIRouter(prefix="/trips", tags=["Trips"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> TripService:
    return TripService(repo=repo)


@router.post("")
def create_trip(
    payload: TripCreateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: TripService = Depends(_service),
):
    return svc.create_trip(caller.user_id, payload)


@router.get("")
def list_trips(
    trip_status: Optional[str] = Query(default=None),
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: TripService = Depends(_service),
):
    return svc.list_trips(caller.user_id, trip_status=trip_status)


@router.get("/{trip_id}")
def get_trip(
    trip_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: TripService = Depends(_service),
):
    return svc.get_trip(trip_id, caller.user_id)


@router.patch("/{trip_id}")
def update_trip(
    trip_id: str,
    payload: TripUpdateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: TripService = Depends(_service),
):
    return svc.update_trip(trip_id, caller.user_id, payload)


@router.delete("/{trip_id}")
def delete_trip(
    trip_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: TripService = Depends(_service),
):
    return svc.delete_trip(trip_id, caller.user_id)
