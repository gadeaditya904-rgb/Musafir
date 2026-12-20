"""Itinerary and activity management service."""

from decimal import Decimal
from typing import Any, Dict, List

from backend.app.core.exceptions import ConflictError, NotFoundError
from backend.app.database.constants import EntityType, KeyPrefix, SCHEMA_VERSION
from backend.app.database.keys import (
    activity_sk,
    itinerary_sk,
    new_activity_id,
    new_itinerary_id,
    trip_pk,
)
from backend.app.database.models import omit_absent, to_decimal_money, utc_now_iso
from backend.app.database.repository import WinterTripRepository
from backend.app.schemas.itinerary import (
    ActivityCreateRequest,
    ActivityReorderRequest,
    ActivityUpdateRequest,
    ItineraryDayCreateRequest,
    ItineraryReviseRequest,
)


class ItineraryService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def get_itinerary(self, trip_id: str, caller_user_id: str) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        return self.repo.get_itinerary(trip_id)

    def create_itinerary_day(
        self, trip_id: str, caller_user_id: str, payload: ItineraryDayCreateRequest
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        existing = self.repo.get_itinerary(trip_id)
        for day in existing.get("itinerary_days", []):
            if int(day.get("day_number", 0)) == payload.day_number:
                raise ConflictError(f"Day {payload.day_number} already exists.")

        now = utc_now_iso()
        item = omit_absent(
            {
                "PK": trip_pk(trip_id),
                "SK": itinerary_sk(payload.day_number),
                "entity_type": EntityType.ITINERARY.value,
                "schema_version": SCHEMA_VERSION,
                "data_origin": "PRODUCTION",
                "created_at": now,
                "updated_at": now,
                "updated_by": caller_user_id,
                "item_version": 1,
                "itinerary_id": new_itinerary_id(),
                "trip_id": trip_id,
                "day_number": payload.day_number,
                "travel_date": payload.travel_date,
                "title": payload.title.strip(),
                "description": payload.description,
                "total_day_cost": Decimal("0"),
                "currency": payload.currency.upper(),
            }
        )
        self.repo.trips_table().put_item(Item=self.repo._serialize_item(item))
        return item

    def revise_itinerary(
        self, trip_id: str, caller_user_id: str, payload: ItineraryReviseRequest
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        if not payload.approved:
            return {
                "status": "PROPOSED_PENDING_APPROVAL",
                "trip_id": trip_id,
                "day_number": payload.day_number,
                "change_reason": payload.change_reason,
                "proposed_title": payload.proposed_title,
                "proposed_description": payload.proposed_description,
                "new_activities": payload.new_activities,
                "replaced_activity_ids": payload.replaced_activity_ids,
            }

        return self.repo.revise_itinerary_day(
            trip_id=trip_id,
            day_number=payload.day_number,
            actor_user_id=caller_user_id,
            change_reason=payload.change_reason,
            new_activities=payload.new_activities,
            replaced_activity_ids=payload.replaced_activity_ids,
            updated_title=payload.proposed_title,
            updated_description=payload.proposed_description,
        )

    def add_activity(
        self, trip_id: str, caller_user_id: str, payload: ActivityCreateRequest
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        now = utc_now_iso()
        act_id = new_activity_id()
        item = omit_absent(
            {
                "PK": trip_pk(trip_id),
                "SK": activity_sk(payload.day_number, act_id),
                "entity_type": EntityType.ACTIVITY.value,
                "schema_version": SCHEMA_VERSION,
                "data_origin": "PRODUCTION",
                "created_at": now,
                "updated_at": now,
                "updated_by": caller_user_id,
                "item_version": 1,
                "activity_id": act_id,
                "trip_id": trip_id,
                "day_number": payload.day_number,
                "title": payload.title.strip(),
                "category": payload.category,
                "start_time": payload.start_time,
                "end_time": payload.end_time,
                "location": payload.location,
                "estimated_cost": to_decimal_money(payload.estimated_cost),
                "currency": payload.currency.upper(),
                "weather_suitability": payload.weather_suitability,
                "status": "PLANNED",
                "notes": payload.notes,
            }
        )
        self.repo.trips_table().put_item(Item=self.repo._serialize_item(item))
        return item

    def _find_activity(self, trip_id: str, activity_id: str) -> Dict[str, Any]:
        itinerary = self.repo.get_itinerary(trip_id)
        for act in itinerary.get("activities", []):
            if act.get("activity_id") == activity_id:
                return act
        raise NotFoundError("Activity not found.")

    def update_activity(
        self,
        trip_id: str,
        activity_id: str,
        caller_user_id: str,
        payload: ActivityUpdateRequest,
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        current = self._find_activity(trip_id, activity_id)
        updates = payload.model_dump(exclude_none=True)
        if "estimated_cost" in updates:
            updates["estimated_cost"] = to_decimal_money(updates["estimated_cost"])
        updates["updated_at"] = utc_now_iso()
        updates["updated_by"] = caller_user_id
        updates["item_version"] = int(current.get("item_version", 1)) + 1
        merged = omit_absent({**current, **updates})
        self.repo.trips_table().put_item(Item=self.repo._serialize_item(merged))
        return merged

    def delete_activity(
        self, trip_id: str, activity_id: str, caller_user_id: str
    ) -> Dict[str, str]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        current = self._find_activity(trip_id, activity_id)
        self.repo.trips_table().delete_item(
            Key={"PK": current["PK"], "SK": current["SK"]}
        )
        return {"deleted": activity_id}

    def reorder_activities(
        self, trip_id: str, caller_user_id: str, payload: ActivityReorderRequest
    ) -> List[Dict[str, Any]]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        itinerary = self.repo.get_itinerary(trip_id)
        by_id = {
            a["activity_id"]: a
            for a in itinerary.get("activities", [])
            if int(a.get("day_number", 0)) == payload.day_number
        }
        reordered: List[Dict[str, Any]] = []
        now = utc_now_iso()
        for idx, act_id in enumerate(payload.ordered_activity_ids, start=1):
            if act_id not in by_id:
                raise NotFoundError(f"Activity '{act_id}' not found on day {payload.day_number}.")
            item = {
                **by_id[act_id],
                "sort_order": idx,
                "updated_at": now,
                "updated_by": caller_user_id,
                "item_version": int(by_id[act_id].get("item_version", 1)) + 1,
            }
            self.repo.trips_table().put_item(Item=self.repo._serialize_item(item))
            reordered.append(item)
        return reordered
