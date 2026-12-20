"""
WinterTrip AI — DynamoDB Repository / Data-Access Layer.

Implements all documented access patterns for:
- WT_Users (USER_PROFILE, USER_PREFERENCES, EMAIL_LOCK, GROUP, GROUP_MEMBERSHIP)
- WT_Trips (TRIP, ITINERARY, ITINERARY_HISTORY, ACTIVITY, WEATHER, BUDGET,
            PACKING_ITEM, SIMULATION, GROUP_TRIP, IDEMPOTENCY)
- WT_Destinations (DESTINATION, ATTRACTION)

Strictly uses GetItem, Query, BatchGetItem, and TransactWriteItems.
Never uses Scan.
"""

import time
from decimal import Decimal
from typing import Any, Dict, List, Optional

from boto3.dynamodb.conditions import Attr, Key
from boto3.dynamodb.types import TypeSerializer
from botocore.exceptions import ClientError

from backend.app.database.config import get_dynamodb_client, get_dynamodb_resource, get_table_names
from backend.app.database.constants import (
    EntityType,
    IDEMPOTENCY_TTL_SECONDS,
    IndexName,
    KeyPrefix,
    StaticSK,
    WEATHER_TTL_SECONDS,
)
from backend.app.database.keys import (
    activity_sk,
    attraction_sk,
    budget_sk,
    country_gsi1_pk,
    destination_pk,
    email_lock_pk,
    group_member_sk,
    group_pk,
    group_trip_sk,
    idempotency_pk,
    itinerary_history_sk,
    itinerary_sk,
    name_gsi_sk,
    new_activity_id,
    new_budget_id,
    new_group_id,
    new_group_trip_id,
    new_itinerary_id,
    new_packing_item_id,
    new_simulation_id,
    new_trip_id,
    new_weather_id,
    packing_sk,
    region_gsi2_pk,
    simulation_sk,
    trip_gsi1_sk,
    trip_pk,
    user_pk,
    weather_sk,
)
from backend.app.database.models import (
    base_item,
    omit_absent,
    to_decimal_coord,
    to_decimal_money,
    utc_now_iso,
)


class DatabaseError(Exception):
    """Base error for database operations."""


class NotFoundError(DatabaseError):
    """Raised when a requested item does not exist."""


class ConflictError(DatabaseError):
    """Raised on conditional write / optimistic lock / uniqueness failure."""


class AuthorizationError(DatabaseError):
    """Raised when caller lacks ownership or active group membership."""


class WinterTripRepository:
    """Repository wrapping boto3 DynamoDB operations for WinterTrip AI."""

    def __init__(self, dynamodb_resource=None, dynamodb_client=None):
        self._resource = dynamodb_resource or get_dynamodb_resource()
        self._client = dynamodb_client or get_dynamodb_client()
        self._names = get_table_names()
        self._serializer = TypeSerializer()

    @property
    def users_table(self):
        return self._resource.Table(self._names.users)

    @property
    def trips_table(self):
        return self._resource.Table(self._names.trips)

    @property
    def destinations_table(self):
        return self._resource.Table(self._names.destinations)

    def _serialize_item(self, item: Dict[str, Any]) -> Dict[str, Any]:
        return {k: self._serializer.serialize(v) for k, v in omit_absent(item).items()}

    # =========================================================================
    # WT_Users: Profiles, Preferences, Email Lock, Groups
    # =========================================================================

    def create_user_on_first_signin(
        self,
        *,
        user_id: str,
        full_name: str,
        email: str,
        country: str = "IN",
        preferred_currency: str = "INR",
        phone: Optional[str] = None,
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        pk = user_pk(user_id)
        normalized_email = email.strip().lower()

        profile = omit_absent(
            {
                **base_item(pk, StaticSK.PROFILE, EntityType.USER_PROFILE, created_at=now),
                "updated_at": now,
                "updated_by": user_id,
                "item_version": 1,
                "user_id": user_id,
                "full_name": full_name.strip(),
                "email": normalized_email,
                "phone": phone,
                "country": country.upper(),
                "preferred_currency": preferred_currency.upper(),
                "account_status": "ACTIVE",
            }
        )

        preferences = omit_absent(
            {
                **base_item(pk, StaticSK.PREFERENCES, EntityType.USER_PREFERENCES, created_at=now),
                "updated_at": now,
                "updated_by": user_id,
                "item_version": 1,
                "user_id": user_id,
                "preferred_climate": "ANY",
                "travel_style": "COMFORT",
                "budget_category": "MID_RANGE",
                "notification_preferences": {
                    "email": True,
                    "sms": False,
                    "push": True,
                    "weather_alerts": True,
                    "trip_reminders": True,
                },
            }
        )

        email_lock = omit_absent(
            {
                **base_item(
                    email_lock_pk(normalized_email),
                    StaticSK.LOCK,
                    EntityType.EMAIL_LOCK,
                    created_at=now,
                ),
                "user_id": user_id,
            }
        )

        try:
            self._client.transact_write_items(
                TransactItems=[
                    {
                        "Put": {
                            "TableName": self._names.users,
                            "Item": self._serialize_item(profile),
                            "ConditionExpression": "attribute_not_exists(PK)",
                        }
                    },
                    {
                        "Put": {
                            "TableName": self._names.users,
                            "Item": self._serialize_item(preferences),
                            "ConditionExpression": "attribute_not_exists(PK)",
                        }
                    },
                    {
                        "Put": {
                            "TableName": self._names.users,
                            "Item": self._serialize_item(email_lock),
                            "ConditionExpression": "attribute_not_exists(PK)",
                        }
                    },
                ]
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "TransactionCanceledException":
                raise ConflictError("User profile or email lock already exists.") from exc
            raise
        return profile

    def get_user_profile(self, user_id: str) -> Optional[Dict[str, Any]]:
        resp = self.users_table.get_item(Key={"PK": user_pk(user_id), "SK": StaticSK.PROFILE})
        return resp.get("Item")

    def get_user_preferences(self, user_id: str) -> Optional[Dict[str, Any]]:
        resp = self.users_table.get_item(Key={"PK": user_pk(user_id), "SK": StaticSK.PREFERENCES})
        return resp.get("Item")

    def get_user_profile_and_preferences(self, user_id: str) -> Dict[str, Any]:
        resp = self.users_table.query(KeyConditionExpression=Key("PK").eq(user_pk(user_id)))
        result: Dict[str, Any] = {"profile": None, "preferences": None}
        for item in resp.get("Items", []):
            if item.get("SK") == StaticSK.PROFILE:
                result["profile"] = item
            elif item.get("SK") == StaticSK.PREFERENCES:
                result["preferences"] = item
        return result

    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        resp = self.users_table.get_item(
            Key={"PK": email_lock_pk(email), "SK": StaticSK.LOCK}
        )
        return resp.get("Item")

    def batch_get_preferences(self, user_ids: List[str]) -> List[Dict[str, Any]]:
        if not user_ids:
            return []
        unique_ids = list(dict.fromkeys(user_ids))[:100]
        keys = [{"PK": user_pk(uid), "SK": StaticSK.PREFERENCES} for uid in unique_ids]
        resp = self._resource.batch_get_item(RequestItems={self._names.users: {"Keys": keys}})
        return resp.get("Responses", {}).get(self._names.users, [])

    def create_group(self, *, owner_user_id: str, group_name: str) -> Dict[str, Any]:
        now = utc_now_iso()
        gid = new_group_id()
        pk = group_pk(gid)

        group_item = omit_absent(
            {
                **base_item(pk, StaticSK.METADATA, EntityType.GROUP, created_at=now),
                "updated_at": now,
                "updated_by": owner_user_id,
                "item_version": 1,
                "group_id": gid,
                "group_name": group_name.strip(),
                "owner_user_id": owner_user_id,
                "group_status": "ACTIVE",
            }
        )

        owner_membership = omit_absent(
            {
                **base_item(pk, group_member_sk(owner_user_id), EntityType.GROUP_MEMBERSHIP, created_at=now),
                "updated_at": now,
                "updated_by": owner_user_id,
                "item_version": 1,
                "group_id": gid,
                "user_id": owner_user_id,
                "membership_role": "OWNER",
                "membership_status": "ACTIVE",
                "joined_at": now,
                "GSI1PK": user_pk(owner_user_id),
                "GSI1SK": pk,
            }
        )

        self._client.transact_write_items(
            TransactItems=[
                {
                    "Put": {
                        "TableName": self._names.users,
                        "Item": self._serialize_item(group_item),
                        "ConditionExpression": "attribute_not_exists(PK)",
                    }
                },
                {
                    "Put": {
                        "TableName": self._names.users,
                        "Item": self._serialize_item(owner_membership),
                        "ConditionExpression": "attribute_not_exists(SK)",
                    }
                },
            ]
        )
        return group_item

    def add_group_member(
        self,
        *,
        group_id: str,
        user_id: str,
        actor_user_id: str,
        role: str = "MEMBER",
        status: str = "ACTIVE",
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        pk = group_pk(group_id)
        item = omit_absent(
            {
                **base_item(pk, group_member_sk(user_id), EntityType.GROUP_MEMBERSHIP, created_at=now),
                "updated_at": now,
                "updated_by": actor_user_id,
                "item_version": 1,
                "group_id": group_id,
                "user_id": user_id,
                "membership_role": role,
                "membership_status": status,
                "joined_at": now if status == "ACTIVE" else None,
                "GSI1PK": user_pk(user_id),
                "GSI1SK": pk,
            }
        )
        try:
            self.users_table.put_item(
                Item=item,
                ConditionExpression="attribute_not_exists(SK)",
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise ConflictError("Group membership already exists.") from exc
            raise
        return item

    def list_group_members(self, group_id: str) -> List[Dict[str, Any]]:
        resp = self.users_table.query(
            KeyConditionExpression=Key("PK").eq(group_pk(group_id))
            & Key("SK").begins_with(KeyPrefix.MEMBER)
        )
        return resp.get("Items", [])

    def list_user_groups(self, user_id: str) -> List[Dict[str, Any]]:
        resp = self.users_table.query(
            IndexName=IndexName.USERS_GSI1,
            KeyConditionExpression=Key("GSI1PK").eq(user_pk(user_id)),
        )
        return resp.get("Items", [])

    # =========================================================================
    # WT_Trips: Trips, Authorization, Itineraries, Activities, Weather, Budget
    # =========================================================================

    def create_trip(
        self,
        *,
        user_id: str,
        starting_city: str,
        destination_id: str,
        start_date: str,
        end_date: str,
        travellers: int,
        total_budget: Decimal | int | float | str,
        currency: str = "INR",
        trip_name: Optional[str] = None,
        interests: Optional[List[str]] = None,
        trip_status: str = "PLANNED",
        client_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        tid = new_trip_id()
        pk = trip_pk(tid)

        trip_item = omit_absent(
            {
                **base_item(pk, StaticSK.METADATA, EntityType.TRIP, created_at=now),
                "updated_at": now,
                "updated_by": user_id,
                "item_version": 1,
                "trip_id": tid,
                "user_id": user_id,
                "trip_name": trip_name,
                "starting_city": starting_city.strip(),
                "destination_id": destination_id,
                "start_date": start_date,
                "end_date": end_date,
                "travellers": int(travellers),
                "total_budget": to_decimal_money(total_budget),
                "currency": currency.upper(),
                "interests": interests,
                "trip_status": trip_status,
                "GSI1PK": user_pk(user_id),
                "GSI1SK": trip_gsi1_sk(start_date, tid),
            }
        )

        if client_key:
            idem_item = omit_absent(
                {
                    **base_item(
                        idempotency_pk(user_id, client_key),
                        StaticSK.CREATE_TRIP,
                        EntityType.IDEMPOTENCY,
                        created_at=now,
                    ),
                    "trip_id": tid,
                    "ttl_epoch": int(time.time()) + IDEMPOTENCY_TTL_SECONDS,
                }
            )
            try:
                self._client.transact_write_items(
                    TransactItems=[
                        {
                            "Put": {
                                "TableName": self._names.trips,
                                "Item": self._serialize_item(idem_item),
                                "ConditionExpression": "attribute_not_exists(PK)",
                            }
                        },
                        {
                            "Put": {
                                "TableName": self._names.trips,
                                "Item": self._serialize_item(trip_item),
                                "ConditionExpression": "attribute_not_exists(PK)",
                            }
                        },
                    ]
                )
            except ClientError as exc:
                if exc.response["Error"]["Code"] == "TransactionCanceledException":
                    existing = self.trips_table.get_item(
                        Key={"PK": idempotency_pk(user_id, client_key), "SK": StaticSK.CREATE_TRIP}
                    ).get("Item")
                    if existing:
                        existing_trip = self.get_trip(existing["trip_id"])
                        if existing_trip:
                            return existing_trip
                    raise ConflictError("Duplicate trip creation request.") from exc
                raise
        else:
            self.trips_table.put_item(
                Item=trip_item,
                ConditionExpression="attribute_not_exists(PK)",
            )
        return trip_item

    def get_trip(self, trip_id: str) -> Optional[Dict[str, Any]]:
        resp = self.trips_table.get_item(Key={"PK": trip_pk(trip_id), "SK": StaticSK.METADATA})
        item = resp.get("Item")
        if item and item.get("deleted_at"):
            return None
        return item

    def authorize_trip_access(self, trip_id: str, caller_user_id: str) -> Dict[str, Any]:
        """
        Enforce ownership or active group membership before any trip read/write.
        Returns the TRIP metadata item if authorized.
        """
        trip = self.get_trip(trip_id)
        if not trip:
            raise NotFoundError(f"Trip {trip_id} not found.")
        if trip.get("user_id") == caller_user_id:
            return trip

        group_trips = self.trips_table.query(
            KeyConditionExpression=Key("PK").eq(trip_pk(trip_id))
            & Key("SK").begins_with(KeyPrefix.GROUPTRIP)
        ).get("Items", [])

        for gt in group_trips:
            if gt.get("group_status") != "ACTIVE":
                continue
            member = self.users_table.get_item(
                Key={"PK": group_pk(gt["group_id"]), "SK": group_member_sk(caller_user_id)}
            ).get("Item")
            if member and member.get("membership_status") == "ACTIVE":
                return trip

        raise AuthorizationError(f"User {caller_user_id} is not authorized for trip {trip_id}.")

    def list_user_trips(
        self,
        user_id: str,
        *,
        limit: int = 20,
        last_evaluated_key: Optional[Dict[str, Any]] = None,
        trip_status: Optional[str] = None,
    ) -> Dict[str, Any]:
        kwargs: Dict[str, Any] = {
            "IndexName": IndexName.TRIPS_GSI1,
            "KeyConditionExpression": Key("GSI1PK").eq(user_pk(user_id)),
            "ScanIndexForward": False,
            "Limit": limit,
        }
        if last_evaluated_key:
            kwargs["ExclusiveStartKey"] = last_evaluated_key
        if trip_status:
            kwargs["FilterExpression"] = Attr("trip_status").eq(trip_status)

        resp = self.trips_table.query(**kwargs)
        return {
            "items": resp.get("Items", []),
            "last_evaluated_key": resp.get("LastEvaluatedKey"),
        }

    def update_trip(
        self,
        trip_id: str,
        *,
        actor_user_id: str,
        expected_item_version: int,
        updates: Dict[str, Any],
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        allowed_fields = {
            "trip_name",
            "starting_city",
            "destination_id",
            "start_date",
            "end_date",
            "travellers",
            "total_budget",
            "currency",
            "interests",
            "trip_status",
        }
        expr_parts = ["updated_at = :updated_at", "updated_by = :updated_by", "item_version = item_version + :inc"]
        expr_values: Dict[str, Any] = {
            ":updated_at": now,
            ":updated_by": actor_user_id,
            ":inc": 1,
            ":expected": expected_item_version,
        }

        for idx, (field, value) in enumerate(updates.items()):
            if field not in allowed_fields or value is None:
                continue
            placeholder = f":v{idx}"
            if field == "total_budget":
                value = to_decimal_money(value)
            expr_parts.append(f"{field} = {placeholder}")
            expr_values[placeholder] = value

        try:
            resp = self.trips_table.update_item(
                Key={"PK": trip_pk(trip_id), "SK": StaticSK.METADATA},
                UpdateExpression="SET " + ", ".join(expr_parts),
                ConditionExpression="attribute_exists(PK) AND item_version = :expected AND attribute_not_exists(deleted_at)",
                ExpressionAttributeValues=expr_values,
                ReturnValues="ALL_NEW",
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise ConflictError("Trip update failed: version mismatch or trip missing.") from exc
            raise
        return resp["Attributes"]

    def delete_trip(
        self,
        trip_id: str,
        *,
        actor_user_id: str,
        expected_item_version: int,
    ) -> Dict[str, Any]:
        """Soft-delete a trip by setting deleted_at and trip_status = ARCHIVED."""
        now = utc_now_iso()
        try:
            resp = self.trips_table.update_item(
                Key={"PK": trip_pk(trip_id), "SK": StaticSK.METADATA},
                UpdateExpression=(
                    "SET deleted_at = :deleted_at, trip_status = :status, "
                    "updated_at = :updated_at, updated_by = :updated_by, "
                    "item_version = item_version + :inc"
                ),
                ConditionExpression="attribute_exists(PK) AND item_version = :expected AND attribute_not_exists(deleted_at)",
                ExpressionAttributeValues={
                    ":deleted_at": now,
                    ":status": "ARCHIVED",
                    ":updated_at": now,
                    ":updated_by": actor_user_id,
                    ":inc": 1,
                    ":expected": expected_item_version,
                },
                ReturnValues="ALL_NEW",
            )
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise ConflictError("Trip delete failed: version mismatch or already deleted.") from exc
            raise
        return resp["Attributes"]

    def save_itinerary(
        self,
        *,
        trip_id: str,
        day_number: int,
        travel_date: str,
        title: str,
        total_day_cost: Decimal | int | float | str,
        currency: str = "INR",
        generated_by: str = "AI_ENGINE",
        change_reason: str = "INITIAL",
        description: Optional[str] = None,
        basis_weather_ids: Optional[List[str]] = None,
        source_simulation_id: Optional[str] = None,
        activities: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        pk = trip_pk(trip_id)
        itn_id = new_itinerary_id()

        itin_item = omit_absent(
            {
                **base_item(pk, itinerary_sk(day_number), EntityType.ITINERARY, created_at=now),
                "updated_at": now,
                "updated_by": f"system:{generated_by.lower()}" if generated_by != "USER" else "USER",
                "itinerary_id": itn_id,
                "trip_id": trip_id,
                "day_number": day_number,
                "travel_date": travel_date,
                "title": title,
                "description": description,
                "total_day_cost": to_decimal_money(total_day_cost),
                "currency": currency.upper(),
                "version": 1,
                "generated_at": now,
                "generated_by": generated_by,
                "change_reason": change_reason,
                "basis_weather_ids": basis_weather_ids,
                "source_simulation_id": source_simulation_id,
            }
        )

        transact_items: List[Dict[str, Any]] = [
            {
                "Put": {
                    "TableName": self._names.trips,
                    "Item": self._serialize_item(itin_item),
                    "ConditionExpression": "attribute_not_exists(SK)",
                }
            }
        ]

        saved_activities: List[Dict[str, Any]] = []
        for act in activities or []:
            act_id = act.get("activity_id") or new_activity_id()
            act_item = omit_absent(
                {
                    **base_item(pk, activity_sk(day_number, act_id), EntityType.ACTIVITY, created_at=now),
                    "updated_at": now,
                    "updated_by": "system:ai-engine",
                    "item_version": 1,
                    "activity_id": act_id,
                    "trip_id": trip_id,
                    "day_number": day_number,
                    "activity_name": act["activity_name"],
                    "description": act.get("description"),
                    "start_time": act["start_time"],
                    "end_time": act["end_time"],
                    "estimated_cost": to_decimal_money(act.get("estimated_cost", 0)),
                    "currency": act.get("currency", currency).upper(),
                    "location_name": act["location_name"],
                    "latitude": to_decimal_coord(act["latitude"]) if act.get("latitude") is not None else None,
                    "longitude": to_decimal_coord(act["longitude"]) if act.get("longitude") is not None else None,
                    "weather_suitable": bool(act.get("weather_suitable", True)),
                    "suitability_reason": act.get("suitability_reason"),
                    "status": act.get("status", "PLANNED"),
                    "attraction_id": act.get("attraction_id"),
                }
            )
            saved_activities.append(act_item)
            transact_items.append(
                {
                    "Put": {
                        "TableName": self._names.trips,
                        "Item": self._serialize_item(act_item),
                        "ConditionExpression": "attribute_not_exists(SK)",
                    }
                }
            )

        self._client.transact_write_items(TransactItems=transact_items)
        return {"itinerary": itin_item, "activities": saved_activities}

    def get_itinerary(self, trip_id: str) -> Dict[str, Any]:
        """Return current ITINERARY days and ACTIVITY items (never ITINERARY_HISTORY)."""
        pk = trip_pk(trip_id)
        days = self.trips_table.query(
            KeyConditionExpression=Key("PK").eq(pk) & Key("SK").begins_with(KeyPrefix.ITIN)
        ).get("Items", [])
        activities = self.trips_table.query(
            KeyConditionExpression=Key("PK").eq(pk) & Key("SK").begins_with(KeyPrefix.ACT)
        ).get("Items", [])
        return {"itinerary_days": days, "activities": activities}

    def revise_itinerary_day(
        self,
        *,
        trip_id: str,
        day_number: int,
        expected_version: int,
        new_title: str,
        new_total_day_cost: Decimal | int | float | str,
        change_reason: str,
        generated_by: str,
        actor_user_id: str,
        replaced_activity_ids: List[str],
        new_activities: List[Dict[str, Any]],
        basis_weather_ids: Optional[List[str]] = None,
        source_simulation_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Atomically:
        1. Put ITINERARY_HISTORY copy of the old day.
        2. Update ITIN#D<DD> with version = :expected -> :expected + 1.
        3. Mark replaced activities status = REPLACED.
        4. Put new activities.
        """
        now = utc_now_iso()
        pk = trip_pk(trip_id)
        old_day = self.trips_table.get_item(
            Key={"PK": pk, "SK": itinerary_sk(day_number)}
        ).get("Item")
        if not old_day:
            raise NotFoundError(f"Itinerary day {day_number} not found for trip {trip_id}.")

        history_item = omit_absent(
            {
                **old_day,
                "SK": itinerary_history_sk(day_number, expected_version),
                "entity_type": EntityType.ITINERARY_HISTORY.value,
                "superseded_at": now,
            }
        )
        history_item.pop("updated_at", None)
        history_item.pop("updated_by", None)

        transact_items: List[Dict[str, Any]] = [
            {
                "Put": {
                    "TableName": self._names.trips,
                    "Item": self._serialize_item(history_item),
                    "ConditionExpression": "attribute_not_exists(SK)",
                }
            },
            {
                "Update": {
                    "TableName": self._names.trips,
                    "Key": self._serialize_item({"PK": pk, "SK": itinerary_sk(day_number)}),
                    "UpdateExpression": (
                        "SET title = :title, total_day_cost = :cost, version = :new_ver, "
                        "generated_at = :now, generated_by = :gen_by, change_reason = :reason, "
                        "updated_at = :now, updated_by = :actor"
                    ),
                    "ConditionExpression": "version = :expected",
                    "ExpressionAttributeValues": self._serialize_item(
                        {
                            ":title": new_title,
                            ":cost": to_decimal_money(new_total_day_cost),
                            ":new_ver": expected_version + 1,
                            ":now": now,
                            ":gen_by": generated_by,
                            ":reason": change_reason,
                            ":actor": actor_user_id,
                            ":expected": expected_version,
                        }
                    ),
                }
            },
        ]

        created_acts: List[Dict[str, Any]] = []
        for idx, act in enumerate(new_activities):
            act_id = act.get("activity_id") or new_activity_id()
            replaced_id = replaced_activity_ids[idx] if idx < len(replaced_activity_ids) else None
            if replaced_id:
                transact_items.append(
                    {
                        "Update": {
                            "TableName": self._names.trips,
                            "Key": self._serialize_item(
                                {"PK": pk, "SK": activity_sk(day_number, replaced_id)}
                            ),
                            "UpdateExpression": "SET #st = :replaced, replaced_by = :new_id, updated_at = :now, updated_by = :actor",
                            "ExpressionAttributeNames": {"#st": "status"},
                            "ExpressionAttributeValues": self._serialize_item(
                                {
                                    ":replaced": "REPLACED",
                                    ":new_id": act_id,
                                    ":now": now,
                                    ":actor": actor_user_id,
                                }
                            ),
                        }
                    }
                )

            act_item = omit_absent(
                {
                    **base_item(pk, activity_sk(day_number, act_id), EntityType.ACTIVITY, created_at=now),
                    "updated_at": now,
                    "updated_by": actor_user_id,
                    "item_version": 1,
                    "activity_id": act_id,
                    "trip_id": trip_id,
                    "day_number": day_number,
                    "activity_name": act["activity_name"],
                    "description": act.get("description"),
                    "start_time": act["start_time"],
                    "end_time": act["end_time"],
                    "estimated_cost": to_decimal_money(act.get("estimated_cost", 0)),
                    "currency": act.get("currency", old_day.get("currency", "INR")).upper(),
                    "location_name": act["location_name"],
                    "weather_suitable": bool(act.get("weather_suitable", True)),
                    "status": "PLANNED",
                }
            )
            created_acts.append(act_item)
            transact_items.append(
                {
                    "Put": {
                        "TableName": self._names.trips,
                        "Item": self._serialize_item(act_item),
                        "ConditionExpression": "attribute_not_exists(SK)",
                    }
                }
            )

        try:
            self._client.transact_write_items(TransactItems=transact_items)
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "TransactionCanceledException":
                raise ConflictError("Itinerary revision failed due to concurrent version change.") from exc
            raise
        return {"new_version": expected_version + 1, "created_activities": created_acts}

    def save_weather_snapshot(
        self,
        *,
        trip_id: str,
        forecast_date: str,
        temperature: Decimal | float | int,
        feels_like: Decimal | float | int,
        precipitation_probability: int,
        wind_speed: Decimal | float | int,
        weather_condition: str,
        source: str,
        is_decision_snapshot: bool = False,
        source_ref: Optional[str] = None,
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        wx_id = new_weather_id()
        item = omit_absent(
            {
                **base_item(
                    trip_pk(trip_id),
                    weather_sk(forecast_date, now),
                    EntityType.WEATHER,
                    created_at=now,
                ),
                "weather_id": wx_id,
                "trip_id": trip_id,
                "forecast_date": forecast_date,
                "temperature": Decimal(str(temperature)),
                "feels_like": Decimal(str(feels_like)),
                "precipitation_probability": int(precipitation_probability),
                "wind_speed": Decimal(str(wind_speed)),
                "weather_condition": weather_condition,
                "source": source,
                "source_ref": source_ref,
                "fetched_at": now,
                "is_decision_snapshot": is_decision_snapshot,
                "ttl_epoch": None if is_decision_snapshot else int(time.time()) + WEATHER_TTL_SECONDS,
            }
        )
        self.trips_table.put_item(Item=item)
        return item

    def get_latest_weather_for_date(self, trip_id: str, forecast_date: str) -> Optional[Dict[str, Any]]:
        resp = self.trips_table.query(
            KeyConditionExpression=Key("PK").eq(trip_pk(trip_id))
            & Key("SK").begins_with(f"{KeyPrefix.WX}{forecast_date}#"),
            ScanIndexForward=False,
            Limit=1,
        )
        items = resp.get("Items", [])
        return items[0] if items else None

    def save_budget_version(
        self,
        *,
        trip_id: str,
        version: int,
        transport_cost: Decimal | int | float | str,
        accommodation_cost: Decimal | int | float | str,
        food_cost: Decimal | int | float | str,
        activities_cost: Decimal | int | float | str,
        other_cost: Decimal | int | float | str,
        currency: str = "INR",
        price_basis: str = "ESTIMATE",
        change_reason: str = "INITIAL",
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        t_cost = to_decimal_money(transport_cost)
        a_cost = to_decimal_money(accommodation_cost)
        f_cost = to_decimal_money(food_cost)
        act_cost = to_decimal_money(activities_cost)
        o_cost = to_decimal_money(other_cost)
        total = t_cost + a_cost + f_cost + act_cost + o_cost

        item = omit_absent(
            {
                **base_item(trip_pk(trip_id), budget_sk(version), EntityType.BUDGET, created_at=now),
                "budget_id": new_budget_id(),
                "trip_id": trip_id,
                "version": version,
                "transport_cost": t_cost,
                "accommodation_cost": a_cost,
                "food_cost": f_cost,
                "activities_cost": act_cost,
                "other_cost": o_cost,
                "total_cost": total,
                "currency": currency.upper(),
                "price_basis": price_basis,
                "change_reason": change_reason,
                "calculated_at": now,
            }
        )
        try:
            self.trips_table.put_item(Item=item, ConditionExpression="attribute_not_exists(SK)")
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise ConflictError(f"Budget version {version} already exists.") from exc
            raise
        return item

    def get_latest_budget(self, trip_id: str) -> Optional[Dict[str, Any]]:
        resp = self.trips_table.query(
            KeyConditionExpression=Key("PK").eq(trip_pk(trip_id))
            & Key("SK").begins_with(KeyPrefix.BUDGET),
            ScanIndexForward=False,
            Limit=1,
        )
        items = resp.get("Items", [])
        return items[0] if items else None

    def add_packing_item(
        self,
        *,
        trip_id: str,
        item_name: str,
        category: str,
        quantity: int = 1,
        actor_user_id: str = "system:ai-engine",
        reason: Optional[str] = None,
        is_completed: bool = False,
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        itm_id = new_packing_item_id(item_name)
        item = omit_absent(
            {
                **base_item(trip_pk(trip_id), packing_sk(itm_id), EntityType.PACKING_ITEM, created_at=now),
                "updated_at": now,
                "updated_by": actor_user_id,
                "item_version": 1,
                "item_id": itm_id,
                "trip_id": trip_id,
                "item_name": item_name.strip(),
                "category": category,
                "reason": reason,
                "quantity": int(quantity),
                "is_completed": is_completed,
            }
        )
        try:
            self.trips_table.put_item(Item=item, ConditionExpression="attribute_not_exists(SK)")
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise ConflictError(f"Packing item '{item_name}' already exists for trip {trip_id}.") from exc
            raise
        return item

    def list_packing_items(self, trip_id: str) -> List[Dict[str, Any]]:
        resp = self.trips_table.query(
            KeyConditionExpression=Key("PK").eq(trip_pk(trip_id))
            & Key("SK").begins_with(KeyPrefix.PACK)
        )
        return resp.get("Items", [])

    def save_simulation(
        self,
        *,
        trip_id: str,
        scenario_name: str,
        scenario_type: str,
        original_weather: Dict[str, Any],
        simulated_weather: Dict[str, Any],
        affected_activities: List[str],
        suggested_alternatives: List[Dict[str, Any]],
        revised_itinerary: List[Dict[str, Any]],
        original_budget: Decimal | int | float | str,
        revised_budget: Decimal | int | float | str,
        currency: str = "INR",
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        sim_id = new_simulation_id()
        item = omit_absent(
            {
                **base_item(trip_pk(trip_id), simulation_sk(sim_id), EntityType.SIMULATION, created_at=now),
                "simulation_id": sim_id,
                "trip_id": trip_id,
                "scenario_name": scenario_name,
                "scenario_type": scenario_type,
                "original_weather": original_weather,
                "simulated_weather": simulated_weather,
                "affected_activities": affected_activities,
                "suggested_alternatives": suggested_alternatives,
                "revised_itinerary": revised_itinerary,
                "original_budget": to_decimal_money(original_budget),
                "revised_budget": to_decimal_money(revised_budget),
                "currency": currency.upper(),
            }
        )
        self.trips_table.put_item(Item=item)
        return item

    def list_simulations(self, trip_id: str) -> List[Dict[str, Any]]:
        resp = self.trips_table.query(
            KeyConditionExpression=Key("PK").eq(trip_pk(trip_id))
            & Key("SK").begins_with(KeyPrefix.SIM),
            ScanIndexForward=False,
        )
        return resp.get("Items", [])

    def link_group_trip(
        self,
        *,
        trip_id: str,
        group_id: str,
        created_by: str,
        member_count: int,
    ) -> Dict[str, Any]:
        now = utc_now_iso()
        gt_id = new_group_trip_id()
        item = omit_absent(
            {
                **base_item(trip_pk(trip_id), group_trip_sk(gt_id), EntityType.GROUP_TRIP, created_at=now),
                "updated_at": now,
                "updated_by": created_by,
                "item_version": 1,
                "group_trip_id": gt_id,
                "group_id": group_id,
                "trip_id": trip_id,
                "created_by": created_by,
                "member_count": int(member_count),
                "group_status": "ACTIVE",
                "GSI2PK": group_pk(group_id),
                "GSI2SK": trip_pk(trip_id),
            }
        )
        self.trips_table.put_item(Item=item)
        return item

    def list_group_trips(self, group_id: str) -> List[Dict[str, Any]]:
        resp = self.trips_table.query(
            IndexName=IndexName.TRIPS_GSI2,
            KeyConditionExpression=Key("GSI2PK").eq(group_pk(group_id)),
        )
        return resp.get("Items", [])

    # =========================================================================
    # WT_Destinations: Destinations & Attractions
    # =========================================================================

    def get_destination(self, destination_id: str) -> Optional[Dict[str, Any]]:
        resp = self.destinations_table.get_item(
            Key={"PK": destination_pk(destination_id), "SK": StaticSK.METADATA}
        )
        return resp.get("Item")

    def list_attractions_for_destination(self, destination_id: str) -> List[Dict[str, Any]]:
        resp = self.destinations_table.query(
            KeyConditionExpression=Key("PK").eq(destination_pk(destination_id))
            & Key("SK").begins_with(KeyPrefix.ATTR)
        )
        return resp.get("Items", [])

    def list_destinations_by_country(
        self, country_code: str, *, status: str = "VERIFIED"
    ) -> List[Dict[str, Any]]:
        resp = self.destinations_table.query(
            IndexName=IndexName.DESTINATIONS_GSI1,
            KeyConditionExpression=Key("GSI1PK").eq(country_gsi1_pk(country_code)),
            FilterExpression=Attr("status").eq(status),
        )
        return resp.get("Items", [])

    def list_destinations_by_region(
        self, region_code: str, *, status: str = "VERIFIED"
    ) -> List[Dict[str, Any]]:
        resp = self.destinations_table.query(
            IndexName=IndexName.DESTINATIONS_GSI2,
            KeyConditionExpression=Key("GSI2PK").eq(region_gsi2_pk(region_code)),
            FilterExpression=Attr("status").eq(status),
        )
        return resp.get("Items", [])
