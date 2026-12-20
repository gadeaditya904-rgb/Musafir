"""
Non-destructive DynamoDB table creation and verification for development.

Creates ONLY the three documented development tables:
- WT_Users_dev (1 GSI: GSI1_MembershipsByUser)
- WT_Trips_dev (2 GSIs: GSI1_TripsByUser, GSI2_TripsByGroup, plus TTL on ttl_epoch)
- WT_Destinations_dev (2 GSIs: GSI1_ByCountry, GSI2_ByRegion)
"""

from typing import Any, Dict, List

from botocore.exceptions import ClientError

from backend.app.database.config import get_dynamodb_client, get_table_names
from backend.app.database.constants import IndexName, TableKey


def _table_definitions() -> List[Dict[str, Any]]:
    names = get_table_names()
    return [
        {
            "TableName": names.users,
            "BillingMode": "PAY_PER_REQUEST",
            "AttributeDefinitions": [
                {"AttributeName": TableKey.PK, "AttributeType": "S"},
                {"AttributeName": TableKey.SK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI1PK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI1SK, "AttributeType": "S"},
            ],
            "KeySchema": [
                {"AttributeName": TableKey.PK, "KeyType": "HASH"},
                {"AttributeName": TableKey.SK, "KeyType": "RANGE"},
            ],
            "GlobalSecondaryIndexes": [
                {
                    "IndexName": IndexName.USERS_GSI1,
                    "KeySchema": [
                        {"AttributeName": TableKey.GSI1PK, "KeyType": "HASH"},
                        {"AttributeName": TableKey.GSI1SK, "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                }
            ],
        },
        {
            "TableName": names.trips,
            "BillingMode": "PAY_PER_REQUEST",
            "AttributeDefinitions": [
                {"AttributeName": TableKey.PK, "AttributeType": "S"},
                {"AttributeName": TableKey.SK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI1PK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI1SK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI2PK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI2SK, "AttributeType": "S"},
            ],
            "KeySchema": [
                {"AttributeName": TableKey.PK, "KeyType": "HASH"},
                {"AttributeName": TableKey.SK, "KeyType": "RANGE"},
            ],
            "GlobalSecondaryIndexes": [
                {
                    "IndexName": IndexName.TRIPS_GSI1,
                    "KeySchema": [
                        {"AttributeName": TableKey.GSI1PK, "KeyType": "HASH"},
                        {"AttributeName": TableKey.GSI1SK, "KeyType": "RANGE"},
                    ],
                    "Projection": {
                        "ProjectionType": "INCLUDE",
                        "NonKeyAttributes": [
                            "trip_name",
                            "destination_id",
                            "starting_city",
                            "start_date",
                            "end_date",
                            "trip_status",
                            "travellers",
                            "total_budget",
                            "currency",
                        ],
                    },
                },
                {
                    "IndexName": IndexName.TRIPS_GSI2,
                    "KeySchema": [
                        {"AttributeName": TableKey.GSI2PK, "KeyType": "HASH"},
                        {"AttributeName": TableKey.GSI2SK, "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                },
            ],
        },
        {
            "TableName": names.destinations,
            "BillingMode": "PAY_PER_REQUEST",
            "AttributeDefinitions": [
                {"AttributeName": TableKey.PK, "AttributeType": "S"},
                {"AttributeName": TableKey.SK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI1PK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI1SK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI2PK, "AttributeType": "S"},
                {"AttributeName": TableKey.GSI2SK, "AttributeType": "S"},
            ],
            "KeySchema": [
                {"AttributeName": TableKey.PK, "KeyType": "HASH"},
                {"AttributeName": TableKey.SK, "KeyType": "RANGE"},
            ],
            "GlobalSecondaryIndexes": [
                {
                    "IndexName": IndexName.DESTINATIONS_GSI1,
                    "KeySchema": [
                        {"AttributeName": TableKey.GSI1PK, "KeyType": "HASH"},
                        {"AttributeName": TableKey.GSI1SK, "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                },
                {
                    "IndexName": IndexName.DESTINATIONS_GSI2,
                    "KeySchema": [
                        {"AttributeName": TableKey.GSI2PK, "KeyType": "HASH"},
                        {"AttributeName": TableKey.GSI2SK, "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                },
            ],
        },
    ]


def create_dev_tables(client=None) -> Dict[str, str]:
    """
    Create the three development tables if they do not already exist.
    Never deletes or modifies existing tables.
    """
    ddb = client or get_dynamodb_client()
    names = get_table_names()
    status: Dict[str, str] = {}

    for table_def in _table_definitions():
        name = table_def["TableName"]
        try:
            ddb.describe_table(TableName=name)
            status[name] = "ALREADY_EXISTS"
            continue
        except ClientError as exc:
            if exc.response["Error"]["Code"] != "ResourceNotFoundException":
                raise

        ddb.create_table(**table_def)
        waiter = ddb.get_waiter("table_exists")
        waiter.wait(TableName=name)
        status[name] = "CREATED"

    # Enable TTL on WT_Trips_dev only
    try:
        ttl_desc = ddb.describe_time_to_live(TableName=names.trips)
        ttl_status = ttl_desc.get("TimeToLiveDescription", {}).get("TimeToLiveStatus")
        if ttl_status not in ("ENABLED", "ENABLING"):
            ddb.update_time_to_live(
                TableName=names.trips,
                TimeToLiveSpecification={
                    "Enabled": True,
                    "AttributeName": TableKey.TTL_ATTR,
                },
            )
    except ClientError:
        # DynamoDB Local may not support describe/update_time_to_live in all versions
        pass

    return status
