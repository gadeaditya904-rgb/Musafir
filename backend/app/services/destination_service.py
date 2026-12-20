"""Destination and attraction catalog service."""

from typing import Any, Dict, List, Optional

from boto3.dynamodb.conditions import Attr

from backend.app.core.exceptions import NotFoundError
from backend.app.database.constants import EntityType
from backend.app.database.repository import WinterTripRepository


class DestinationService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def list_destinations(
        self,
        *,
        country_code: Optional[str] = None,
        region_code: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        if country_code and country_code != "ALL":
            items = self.repo.list_destinations_by_country(country_code.upper())
        elif region_code and region_code != "ALL":
            items = self.repo.list_destinations_by_region(region_code.upper())
        else:
            resp = self.repo.destinations_table.scan(
                FilterExpression=Attr("entity_type").eq(EntityType.DESTINATION.value)
            )
            items = resp.get("Items", [])

        if search:
            q = search.strip().lower()
            items = [
                d
                for d in items
                if q in str(d.get("destination_name", "")).lower()
                or q in str(d.get("country", "")).lower()
                or q in str(d.get("state_region", "")).lower()
            ]
        return items

    def get_destination(self, destination_id: str) -> Dict[str, Any]:
        dest = self.repo.get_destination(destination_id)
        if not dest:
            raise NotFoundError("Destination not found.")
        return dest

    def list_attractions_for_destination(
        self, destination_id: str
    ) -> List[Dict[str, Any]]:
        return self.repo.list_attractions_for_destination(destination_id)

    def list_all_attractions(self) -> List[Dict[str, Any]]:
        resp = self.repo.destinations_table().scan(
            FilterExpression=Attr("entity_type").eq(EntityType.ATTRACTION.value)
        )
        return resp.get("Items", [])
