"""Packing list management service."""

from typing import Any, Dict, List

from backend.app.core.exceptions import ConflictError, NotFoundError
from backend.app.database.keys import new_packing_item_id, packing_sk, trip_pk
from backend.app.database.models import omit_absent, utc_now_iso
from backend.app.database.repository import WinterTripRepository
from backend.app.schemas.packing import PackingItemCreateRequest, PackingItemUpdateRequest


class PackingService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def list_packing_items(
        self, trip_id: str, caller_user_id: str
    ) -> List[Dict[str, Any]]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        return self.repo.list_packing_items(trip_id)

    def add_packing_item(
        self, trip_id: str, caller_user_id: str, payload: PackingItemCreateRequest
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        item_id = new_packing_item_id(payload.item_name)
        existing = self.repo.list_packing_items(trip_id)
        if any(i.get("item_id") == item_id for i in existing):
            raise ConflictError(
                f'"{payload.item_name}" is already on this trip\'s packing list.'
            )
        return self.repo.add_packing_item(
            trip_id=trip_id,
            item_name=payload.item_name.strip(),
            category=payload.category,
            reason=payload.reason.strip() if payload.reason else None,
            quantity=payload.quantity,
            actor_user_id=caller_user_id,
        )

    def update_packing_item(
        self,
        trip_id: str,
        item_id: str,
        caller_user_id: str,
        payload: PackingItemUpdateRequest,
    ) -> Dict[str, Any]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        existing = self.repo.list_packing_items(trip_id)
        current = next((i for i in existing if i.get("item_id") == item_id), None)
        if not current:
            raise NotFoundError("Packing item not found.")

        updates = payload.model_dump(exclude_none=True)
        updates["updated_at"] = utc_now_iso()
        updates["updated_by"] = caller_user_id
        updates["item_version"] = int(current.get("item_version", 1)) + 1
        merged = omit_absent({**current, **updates})
        self.repo.trips_table().put_item(Item=self.repo._serialize_item(merged))
        return merged

    def delete_packing_item(
        self, trip_id: str, item_id: str, caller_user_id: str
    ) -> Dict[str, str]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        self.repo.trips_table().delete_item(
            Key={"PK": trip_pk(trip_id), "SK": packing_sk(item_id)}
        )
        return {"deleted": item_id}
