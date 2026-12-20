"""Weather routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.integrations.open_meteo import OpenMeteoClient
from backend.app.schemas.weather import WeatherSnapshotRequest
from backend.app.services.weather_service import WeatherService

router = APIRouter(prefix="/trips/{trip_id}/weather", tags=["Weather"])
public_router = APIRouter(prefix="/weather", tags=["Weather"])


@public_router.get("/forecast")
def get_7day_forecast(destination: str):
    """Fetch 7-day Open-Meteo weather forecast for any destination."""
    return OpenMeteoClient().fetch_7day_forecast(destination)


def _service(repo: WinterTripRepository = Depends(get_repository)) -> WeatherService:
    return WeatherService(repo=repo, weather_client=OpenMeteoClient())


@router.get("")
def list_weather(
    trip_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: WeatherService = Depends(_service),
):
    return svc.list_weather_for_trip(trip_id, caller.user_id)


@router.post("")
def save_weather(
    trip_id: str,
    payload: WeatherSnapshotRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: WeatherService = Depends(_service),
):
    return svc.save_weather_snapshot(trip_id, caller.user_id, payload)
