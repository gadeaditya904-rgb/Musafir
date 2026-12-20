"""Trip management service."""

from typing import Any, Dict, List, Optional

from backend.app.core.exceptions import NotFoundError
from backend.app.database.repository import WinterTripRepository
from backend.app.schemas.trip import TripCreateRequest, TripUpdateRequest


class TripService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def list_trips(
        self, caller_user_id: str, trip_status: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        status_filter = None if not trip_status or trip_status == "ALL" else trip_status
        return self.repo.list_user_trips(
            caller_user_id,
            trip_status=status_filter,
        )

    def get_trip(self, trip_id: str, caller_user_id: str) -> Dict[str, Any]:
        trip = self.repo.authorize_trip_access(trip_id, caller_user_id)
        if not trip:
            raise NotFoundError("Trip not found.")
        return trip

    def create_trip(
        self, caller_user_id: str, payload: TripCreateRequest
    ) -> Dict[str, Any]:
        return self.repo.create_trip(
            user_id=caller_user_id,
            trip_name=payload.trip_name,
            starting_city=payload.starting_city.strip(),
            destination_id=payload.destination_id,
            start_date=payload.start_date.isoformat(),
            end_date=payload.end_date.isoformat(),
            travellers=payload.travellers,
            total_budget=payload.total_budget,
            currency=payload.currency.upper(),
            interests=payload.interests,
            trip_status=payload.trip_status,
        )

    def update_trip(
        self, trip_id: str, caller_user_id: str, payload: TripUpdateRequest
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        return self.repo.update_trip(
            trip_id,
            actor_user_id=caller_user_id,
            expected_item_version=payload.expected_item_version,
            updates=payload.updates,
        )

    def delete_trip(self, trip_id: str, caller_user_id: str) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        return self.repo.delete_trip(trip_id, actor_user_id=caller_user_id)
