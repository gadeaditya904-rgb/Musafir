"""
Key builders, ID generators (ULID), and normalization helpers.
"""

import hashlib
import os
import re
import time
import unicodedata

from backend.app.database.constants import KeyPrefix, StaticSK

_CROCKFORD_BASE32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def generate_ulid() -> str:
    """Generate a 26-character lexicographically sortable ULID."""
    timestamp_ms = int(time.time() * 1000)
    random_bytes = os.urandom(10)

    # 48-bit timestamp -> 10 base32 chars
    ts_chars = []
    for _ in range(10):
        ts_chars.append(_CROCKFORD_BASE32[timestamp_ms & 0x1F])
        timestamp_ms >>= 5
    ts_part = "".join(reversed(ts_chars))

    # 80-bit randomness -> 16 base32 chars
    rand_int = int.from_bytes(random_bytes, "big")
    rand_chars = []
    for _ in range(16):
        rand_chars.append(_CROCKFORD_BASE32[rand_int & 0x1F])
        rand_int >>= 5
    rand_part = "".join(reversed(rand_chars))

    return f"{ts_part}{rand_part}"


def new_trip_id() -> str:
    return f"trip_{generate_ulid()}"


def new_group_id() -> str:
    return f"grp_{generate_ulid()}"


def new_group_trip_id() -> str:
    return f"gtrip_{generate_ulid()}"


def new_itinerary_id() -> str:
    return f"itn_{generate_ulid()}"


def new_activity_id() -> str:
    return f"act_{generate_ulid()}"


def new_weather_id() -> str:
    return f"wx_{generate_ulid()}"


def new_budget_id() -> str:
    return f"bud_{generate_ulid()}"


def new_simulation_id() -> str:
    return f"sim_{generate_ulid()}"


def normalise_slug(value: str) -> str:
    """Lowercase, strip accents, replace non-alphanumeric runs with '-'."""
    normalized = unicodedata.normalize("NFKD", value.strip().lower())
    ascii_only = normalized.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_only).strip("-")
    return slug


def new_packing_item_id(item_name: str) -> str:
    return f"itm_{normalise_slug(item_name)}"


def hash_email(email: str) -> str:
    return hashlib.sha256(email.strip().lower().encode("utf-8")).hexdigest()


def zero_pad_day(day_number: int) -> str:
    if not 1 <= day_number <= 60:
        raise ValueError(f"day_number must be between 1 and 60, got {day_number}")
    return f"D{day_number:02d}"


def zero_pad_version(version: int) -> str:
    if version < 1:
        raise ValueError(f"version must be >= 1, got {version}")
    return f"{version:04d}"


# --- WT_Users keys ---

def user_pk(user_id: str) -> str:
    return f"{KeyPrefix.USER}{user_id}"


def email_lock_pk(email: str) -> str:
    return f"{KeyPrefix.EMAIL}{hash_email(email)}"


def group_pk(group_id: str) -> str:
    return f"{KeyPrefix.GROUP}{group_id}"


def group_member_sk(user_id: str) -> str:
    return f"{KeyPrefix.MEMBER}{user_id}"


# --- WT_Trips keys ---

def trip_pk(trip_id: str) -> str:
    return f"{KeyPrefix.TRIP}{trip_id}"


def trip_gsi1_sk(start_date: str, trip_id: str) -> str:
    return f"{KeyPrefix.TRIP}{start_date}#{trip_id}"


def itinerary_sk(day_number: int) -> str:
    return f"{KeyPrefix.ITIN}{zero_pad_day(day_number)}"


def itinerary_history_sk(day_number: int, version: int) -> str:
    return f"{KeyPrefix.ITINHIST}{zero_pad_day(day_number)}#{zero_pad_version(version)}"


def activity_sk(day_number: int, activity_id: str) -> str:
    return f"{KeyPrefix.ACT}{zero_pad_day(day_number)}#{activity_id}"


def weather_sk(forecast_date: str, fetched_at: str) -> str:
    return f"{KeyPrefix.WX}{forecast_date}#{fetched_at}"


def budget_sk(version: int) -> str:
    return f"{KeyPrefix.BUDGET}{zero_pad_version(version)}"


def packing_sk(item_id: str) -> str:
    return f"{KeyPrefix.PACK}{item_id}"


def simulation_sk(simulation_id: str) -> str:
    return f"{KeyPrefix.SIM}{simulation_id}"


def group_trip_sk(group_trip_id: str) -> str:
    return f"{KeyPrefix.GROUPTRIP}{group_trip_id}"


def idempotency_pk(user_id: str, client_key: str) -> str:
    return f"{KeyPrefix.IDEM}{user_id}#{client_key}"


# --- WT_Destinations keys ---

def destination_pk(destination_id: str) -> str:
    return f"{KeyPrefix.DEST}{destination_id}"


def attraction_sk(attraction_id: str) -> str:
    return f"{KeyPrefix.ATTR}{attraction_id}"


def country_gsi1_pk(country_code: str) -> str:
    return f"{KeyPrefix.COUNTRY}{country_code.upper()}"


def region_gsi2_pk(region_code: str) -> str:
    return f"{KeyPrefix.REGION}{region_code.upper()}"


def name_gsi_sk(name: str) -> str:
    return f"{KeyPrefix.NAME}{normalise_slug(name)}"


__all__ = [
    "StaticSK",
    "generate_ulid",
    "new_trip_id",
    "new_group_id",
    "new_group_trip_id",
    "new_itinerary_id",
    "new_activity_id",
    "new_weather_id",
    "new_budget_id",
    "new_simulation_id",
    "new_packing_item_id",
    "normalise_slug",
    "hash_email",
    "zero_pad_day",
    "zero_pad_version",
    "user_pk",
    "email_lock_pk",
    "group_pk",
    "group_member_sk",
    "trip_pk",
    "trip_gsi1_sk",
    "itinerary_sk",
    "itinerary_history_sk",
    "activity_sk",
    "weather_sk",
    "budget_sk",
    "packing_sk",
    "simulation_sk",
    "group_trip_sk",
    "idempotency_pk",
    "destination_pk",
    "attraction_sk",
    "country_gsi1_pk",
    "region_gsi2_pk",
    "name_gsi_sk",
]
