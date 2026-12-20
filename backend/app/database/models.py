"""
Database-specific validation and serialization helpers.

Enforces:
- Decimal for all money and coordinate numbers (never float).
- ISO 8601 UTC timestamps with 'Z' at seconds precision.
- Omission of None / empty string attributes (never store NULL or "").
- Common attributes on every item: PK, SK, entity_type, schema_version,
  data_origin, created_at.
"""

from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Dict, Union

from backend.app.database.constants import EntityType, SCHEMA_VERSION
from backend.app.database.config import get_data_origin


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_decimal_money(value: Union[int, float, str, Decimal]) -> Decimal:
    """Convert numeric money input to Decimal with at most 2 decimal places."""
    if isinstance(value, float):
        dec = Decimal(str(value))
    elif isinstance(value, Decimal):
        dec = value
    else:
        dec = Decimal(str(value))
    if dec < Decimal("0"):
        raise ValueError(f"Money amount must be >= 0, got {dec}")
    return dec.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP).normalize() if dec % 1 != 0 else dec.quantize(Decimal("1"))


def to_decimal_coord(value: Union[int, float, str, Decimal]) -> Decimal:
    """Convert latitude/longitude to Decimal without float rounding."""
    if isinstance(value, Decimal):
        return value
    return Decimal(str(value))


def omit_absent(item: Dict[str, Any]) -> Dict[str, Any]:
    """
    Return a copy of item with None and empty-string values omitted.
    Lists and dicts are preserved (empty lists are valid in DynamoDB).
    """
    cleaned: Dict[str, Any] = {}
    for k, v in item.items():
        if v is None:
            continue
        if isinstance(v, str) and v == "":
            continue
        if isinstance(v, dict):
            cleaned[k] = omit_absent(v)
        else:
            cleaned[k] = v
    return cleaned


def base_item(
    pk: str,
    sk: str,
    entity_type: EntityType,
    *,
    created_at: str | None = None,
    data_origin: str | None = None,
    schema_version: int = SCHEMA_VERSION,
) -> Dict[str, Any]:
    return {
        "PK": pk,
        "SK": sk,
        "entity_type": entity_type.value,
        "schema_version": schema_version,
        "data_origin": data_origin or get_data_origin(),
        "created_at": created_at or utc_now_iso(),
    }
