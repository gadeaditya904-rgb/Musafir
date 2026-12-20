"""Itinerary routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.itinerary import (
    ItineraryDayCreateRequest,
    ItineraryReviseRequest,
)
from backend.app.services.itinerary_service import ItineraryService

router = APIRouter(prefix="/trips/{trip_id}/itinerary", tags=["Itinerary"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> ItineraryService:
    return ItineraryService(repo=repo)


@router.get("")
def get_itinerary(
    trip_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: ItineraryService = Depends(_service),
):
    return svc.get_itinerary(trip_id, caller.user_id)


@router.post("")
def create_itinerary_day(
    trip_id: str,
    payload: ItineraryDayCreateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: ItineraryService = Depends(_service),
):
    return svc.create_itinerary_day(trip_id, caller.user_id, payload)


@router.post("/revise")
def revise_itinerary(
    trip_id: str,
    payload: ItineraryReviseRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: ItineraryService = Depends(_service),
):
    return svc.revise_itinerary(trip_id, caller.user_id, payload)
