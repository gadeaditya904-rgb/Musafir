"""Budget management service using Decimal arithmetic."""

from decimal import Decimal
from typing import Any, Dict, List

from boto3.dynamodb.conditions import Key

from backend.app.database.constants import KeyPrefix
from backend.app.database.keys import trip_pk
from backend.app.database.models import to_decimal_money
from backend.app.database.repository import WinterTripRepository
from backend.app.schemas.budget import BudgetCreateRequest


class BudgetService:
    def __init__(self, repo: WinterTripRepository):
        self.repo = repo

    def list_budget_history(
        self, trip_id: str, caller_user_id: str
    ) -> List[Dict[str, Any]]:
        self.repo.authorize_trip_access(trip_id, caller_user_id)
        resp = self.repo.trips_table().query(
            KeyConditionExpression=Key("PK").eq(trip_pk(trip_id))
            & Key("SK").begins_with(KeyPrefix.BUDGET),
            ScanIndexForward=False,
        )
        return resp.get("Items", [])

    def save_budget_version(
        self, trip_id: str, caller_user_id: str, payload: BudgetCreateRequest
    ) -> Dict[str, Any]:
        trip = self.repo.authorize_trip_access(trip_id, caller_user_id)
        travellers = max(1, int(trip.get("travellers", 1)))

        t = to_decimal_money(payload.transport_cost)
        a = to_decimal_money(payload.accommodation_cost)
        f = to_decimal_money(payload.food_cost)
        act = to_decimal_money(payload.activities_cost)
        o = to_decimal_money(payload.other_cost)
        total = to_decimal_money(t + a + f + act + o)
        per_person = to_decimal_money(total / Decimal(travellers))

        saved = self.repo.save_budget_version(
            trip_id=trip_id,
            transport_cost=t,
            accommodation_cost=a,
            food_cost=f,
            activities_cost=act,
            other_cost=o,
            currency=payload.currency.upper(),
            price_basis=payload.price_basis,
            change_reason=payload.change_reason,
        )
        saved["per_person_cost"] = per_person
        return saved
