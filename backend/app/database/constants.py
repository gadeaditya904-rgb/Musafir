"""
Table, index, entity type, key prefix, and enum constants
matching the WinterTrip AI DynamoDB Database Design Document.
"""

from enum import Enum


class TableKey:
    PK = "PK"
    SK = "SK"
    GSI1PK = "GSI1PK"
    GSI1SK = "GSI1SK"
    GSI2PK = "GSI2PK"
    GSI2SK = "GSI2SK"
    TTL_ATTR = "ttl_epoch"


class IndexName:
    USERS_GSI1 = "GSI1_MembershipsByUser"
    TRIPS_GSI1 = "GSI1_TripsByUser"
    TRIPS_GSI2 = "GSI2_TripsByGroup"
    DESTINATIONS_GSI1 = "GSI1_ByCountry"
    DESTINATIONS_GSI2 = "GSI2_ByRegion"


class KeyPrefix:
    USER = "USER#"
    EMAIL = "EMAIL#"
    GROUP = "GROUP#"
    MEMBER = "MEMBER#"
    TRIP = "TRIP#"
    ITIN = "ITIN#"
    ITINHIST = "ITINHIST#"
    ACT = "ACT#"
    WX = "WX#"
    BUDGET = "BUDGET#"
    PACK = "PACK#"
    SIM = "SIM#"
    GROUPTRIP = "GROUPTRIP#"
    IDEM = "IDEM#"
    DEST = "DEST#"
    ATTR = "ATTR#"
    COUNTRY = "COUNTRY#"
    REGION = "REGION#"
    NAME = "NAME#"


class StaticSK:
    PROFILE = "PROFILE"
    PREFERENCES = "PREFERENCES"
    LOCK = "LOCK"
    METADATA = "METADATA"
    CREATE_TRIP = "CREATE_TRIP"


class EntityType(str, Enum):
    USER_PROFILE = "USER_PROFILE"
    USER_PREFERENCES = "USER_PREFERENCES"
    EMAIL_LOCK = "EMAIL_LOCK"
    GROUP = "GROUP"
    GROUP_MEMBERSHIP = "GROUP_MEMBERSHIP"
    TRIP = "TRIP"
    ITINERARY = "ITINERARY"
    ITINERARY_HISTORY = "ITINERARY_HISTORY"
    ACTIVITY = "ACTIVITY"
    WEATHER = "WEATHER"
    BUDGET = "BUDGET"
    PACKING_ITEM = "PACKING_ITEM"
    SIMULATION = "SIMULATION"
    GROUP_TRIP = "GROUP_TRIP"
    IDEMPOTENCY = "IDEMPOTENCY"
    DESTINATION = "DESTINATION"
    ATTRACTION = "ATTRACTION"


SCHEMA_VERSION = 1
IDEMPOTENCY_TTL_SECONDS = 24 * 60 * 60
WEATHER_TTL_SECONDS = 14 * 24 * 60 * 60
