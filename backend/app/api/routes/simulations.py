"""Weather simulation routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.simulation import SimulationCreateRequest
from backend.app.services.simulation_service import SimulationService

router = APIRouter(tags=["Simulations"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> SimulationService:
    return SimulationService(repo=repo)


@router.get("/simulations")
def list_all_simulations(
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: SimulationService = Depends(_service),
):
    return svc.list_all_user_simulations(caller.user_id)


@router.get("/trips/{trip_id}/simulations")
def list_trip_simulations(
    trip_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: SimulationService = Depends(_service),
):
    return svc.list_simulations_for_trip(trip_id, caller.user_id)


@router.post("/trips/{trip_id}/simulations")
def create_simulation(
    trip_id: str,
    payload: SimulationCreateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: SimulationService = Depends(_service),
):
    return svc.create_simulation(trip_id, caller.user_id, payload)
