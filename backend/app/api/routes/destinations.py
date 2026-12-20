"""Destination and attraction routes."""

from typing import Optional
from fastapi import APIRouter, Depends, Query

from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.services.destination_service import DestinationService

router = APIRouter(tags=["Destinations"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> DestinationService:
    return DestinationService(repo=repo)


@router.get("/destinations")
def list_destinations(
    country_code: Optional[str] = Query(default=None),
    region_code: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    svc: DestinationService = Depends(_service),
):
    return svc.list_destinations(
        country_code=country_code, region_code=region_code, search=search
    )


@router.get("/destinations/{destination_id}")
def get_destination(
    destination_id: str, svc: DestinationService = Depends(_service)
):
    return svc.get_destination(destination_id)


@router.get("/destinations/{destination_id}/attractions")
def list_destination_attractions(
    destination_id: str, svc: DestinationService = Depends(_service)
):
    return svc.list_attractions_for_destination(destination_id)


@router.get("/attractions")
def list_attractions(svc: DestinationService = Depends(_service)):
    return svc.list_all_attractions()
