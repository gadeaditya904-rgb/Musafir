"""Persistence layer for generated Travel Package Brochures.

Uses the existing DynamoDB `WT_Trips` table (`PK=USER#<user_id>`, `SK=PKG#<package_id>`)
via Query/GetItem/PutItem (no Scan), with a thread-safe local JSON fallback when
DynamoDB is not reachable in local development.
"""

import json
import logging
import threading
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, List, Optional

from boto3.dynamodb.conditions import Key

from backend.app.ai.package_schemas import TravelPackageBrochure
from backend.app.database.keys import generate_ulid
from backend.app.database.repository import WinterTripRepository

logger = logging.getLogger(__name__)

_LOCAL_LOCK = threading.Lock()
_LOCAL_STORE_PATH = Path(__file__).resolve().parents[2] / ".local_packages.json"


def _to_dynamo_safe(obj: Any) -> Any:
    if isinstance(obj, float):
        return Decimal(str(obj))
    if isinstance(obj, dict):
        return {k: _to_dynamo_safe(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_to_dynamo_safe(v) for v in obj]
    return obj


def _from_dynamo_safe(obj: Any) -> Any:
    if isinstance(obj, Decimal):
        return float(obj)
    if isinstance(obj, dict):
        return {k: _from_dynamo_safe(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_from_dynamo_safe(v) for v in obj]
    return obj


class PackageStore:
    def __init__(self, repo: Optional[WinterTripRepository] = None):
        self.repo = repo

    def _read_local(self) -> Dict[str, List[Dict[str, Any]]]:
        if not _LOCAL_STORE_PATH.exists():
            return {}
        try:
            return json.loads(_LOCAL_STORE_PATH.read_text(encoding="utf-8"))
        except Exception:
            return {}

    def _write_local(self, data: Dict[str, List[Dict[str, Any]]]) -> None:
        _LOCAL_STORE_PATH.write_text(json.dumps(data, indent=2, default=str), encoding="utf-8")

    def save(self, user_id: str, brochure: TravelPackageBrochure) -> TravelPackageBrochure:
        now = datetime.now(timezone.utc).isoformat()
        if not brochure.package_id:
            brochure.package_id = f"pkg_{generate_ulid()}"
            brochure.created_at = now
        brochure.updated_at = now

        payload = brochure.model_dump()

        if self.repo is not None:
            try:
                item = {
                    "PK": f"USER#{user_id}",
                    "SK": f"PKG#{brochure.package_id}",
                    "entity_type": "TRAVEL_PACKAGE",
                    "package_id": brochure.package_id,
                    "user_id": user_id,
                    "destination": brochure.overview.destination,
                    "package_title": brochure.overview.package_title,
                    "duration_label": brochure.overview.duration_label,
                    "updated_at": now,
                    "brochure_data": _to_dynamo_safe(payload),
                }
                self.repo.trips_table.put_item(Item=item)
                return brochure
            except Exception as exc:
                logger.info("DynamoDB package save unavailable, using local fallback: %s", type(exc).__name__)

        with _LOCAL_LOCK:
            store = self._read_local()
            user_list = [p for p in store.get(user_id, []) if p.get("package_id") != brochure.package_id]
            user_list.insert(0, payload)
            store[user_id] = user_list[:50]
            self._write_local(store)
        return brochure

    def list_for_user(self, user_id: str) -> List[TravelPackageBrochure]:
        if self.repo is not None:
            try:
                resp = self.repo.trips_table.query(
                    KeyConditionExpression=Key("PK").eq(f"USER#{user_id}") & Key("SK").begins_with("PKG#"),
                    ScanIndexForward=False,
                    Limit=25,
                )
                items = resp.get("Items", [])
                return [
                    TravelPackageBrochure.model_validate(_from_dynamo_safe(it["brochure_data"]))
                    for it in items
                    if "brochure_data" in it
                ]
            except Exception as exc:
                logger.info("DynamoDB package query unavailable, using local fallback: %s", type(exc).__name__)

        with _LOCAL_LOCK:
            store = self._read_local()
            return [TravelPackageBrochure.model_validate(p) for p in store.get(user_id, [])]

    def get(self, user_id: str, package_id: str) -> Optional[TravelPackageBrochure]:
        if self.repo is not None:
            try:
                resp = self.repo.trips_table.get_item(
                    Key={"PK": f"USER#{user_id}", "SK": f"PKG#{package_id}"}
                )
                item = resp.get("Item")
                if item and "brochure_data" in item:
                    return TravelPackageBrochure.model_validate(_from_dynamo_safe(item["brochure_data"]))
            except Exception as exc:
                logger.info("DynamoDB package get unavailable, using local fallback: %s", type(exc).__name__)

        with _LOCAL_LOCK:
            store = self._read_local()
            for p in store.get(user_id, []):
                if p.get("package_id") == package_id:
                    return TravelPackageBrochure.model_validate(p)
        return None

    def delete(self, user_id: str, package_id: str) -> bool:
        if self.repo is not None:
            try:
                self.repo.trips_table.delete_item(
                    Key={"PK": f"USER#{user_id}", "SK": f"PKG#{package_id}"}
                )
                return True
            except Exception as exc:
                logger.info("DynamoDB package delete unavailable, using local fallback: %s", type(exc).__name__)

        with _LOCAL_LOCK:
            store = self._read_local()
            before = len(store.get(user_id, []))
            store[user_id] = [p for p in store.get(user_id, []) if p.get("package_id") != package_id]
            self._write_local(store)
            return len(store[user_id]) < before
