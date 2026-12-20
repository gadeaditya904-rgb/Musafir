"""Budget routes."""

from fastapi import APIRouter, Depends

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.schemas.budget import BudgetCreateRequest
from backend.app.services.budget_service import BudgetService

router = APIRouter(prefix="/trips/{trip_id}/budget", tags=["Budget"])


def _service(repo: WinterTripRepository = Depends(get_repository)) -> BudgetService:
    return BudgetService(repo=repo)


@router.get("")
def list_budget(
    trip_id: str,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: BudgetService = Depends(_service),
):
    return svc.list_budget_history(trip_id, caller.user_id)


@router.post("")
def save_budget(
    trip_id: str,
    payload: BudgetCreateRequest,
    caller: AuthenticatedUser = Depends(get_current_user),
    svc: BudgetService = Depends(_service),
):
    return svc.save_budget_version(trip_id, caller.user_id, payload)
