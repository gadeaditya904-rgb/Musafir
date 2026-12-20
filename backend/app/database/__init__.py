"""
WinterTrip AI — Isolated DynamoDB Database Module.

This module implements the three-table DynamoDB architecture:
- WT_Users_dev (or WT_Users)
- WT_Trips_dev (or WT_Trips)
- WT_Destinations_dev (or WT_Destinations)
"""

from backend.app.database.config import get_dynamodb_resource, get_dynamodb_client, get_table_names
from backend.app.database.constants import EntityType, TableKey

__all__ = [
    "get_dynamodb_resource",
    "get_dynamodb_client",
    "get_table_names",
    "EntityType",
    "TableKey",
]
