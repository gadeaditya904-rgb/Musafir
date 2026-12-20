"""Weather simulation service."""

from typing import Any, Dict, List

from backend.app.database.models import to_decimal_money
from backend.app.database.repository import WinterTripRepository
from backend.app.schemas.simulation import SimulationCreateRequest


class SimulationService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def list_simulations_for_trip(
        self, trip_id: str, caller_user_id: str
    ) -> List[Dict[str, Any]]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        return self.repo.list_simulations(trip_id)

    def list_all_user_simulations(self, caller_user_id: str) -> List[Dict[str, Any]]:
        trips = self.repo.list_user_trips(caller_user_id)
        sims: List[Dict[str, Any]] = []
        for trip in trips:
            tid = trip.get("trip_id")
            if tid:
                sims.extend(self.repo.list_simulations(tid))
        return sorted(sims, key=lambda s: s.get("created_at", ""), reverse=True)

    def create_simulation(
        self, trip_id: str, caller_user_id: str, payload: SimulationCreateRequest
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        return self.repo.save_simulation(
            trip_id=trip_id,
            scenario_name=payload.scenario_name.strip(),
            scenario_type=payload.scenario_type,
            original_weather=payload.original_weather,
            simulated_weather=payload.simulated_weather,
            affected_activities=payload.affected_activities,
            suggested_alternatives=payload.suggested_alternatives,
            revised_itinerary=payload.revised_itinerary,
            original_budget=to_decimal_money(payload.original_budget),
            revised_budget=to_decimal_money(payload.revised_budget),
            currency=payload.currency.upper(),
        )
