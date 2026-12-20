"""
Repeatable, idempotent development-only seed script.

All seeded records use:
- data_origin = "SAMPLE"
- source = "ILLUSTRATIVE_SAMPLE" (for destinations/attractions)
- status = "DRAFT" (for destinations/attractions)
"""

from decimal import Decimal

from backend.app.database.constants import EntityType, StaticSK
from backend.app.database.keys import (
    attraction_sk,
    country_gsi1_pk,
    destination_pk,
    name_gsi_sk,
    region_gsi2_pk,
)
from backend.app.database.models import base_item, omit_absent, utc_now_iso
from backend.app.database.repository import ConflictError, WinterTripRepository


def seed_development_data(repo: WinterTripRepository | None = None) -> dict:
    repo = repo or WinterTripRepository()
    now = utc_now_iso()

    # 1. Sample Destination: Manali (DRAFT + ILLUSTRATIVE_SAMPLE)
    dest_id = "dst_in_manali"
    dest_item = omit_absent(
        {
            **base_item(
                destination_pk(dest_id),
                StaticSK.METADATA,
                EntityType.DESTINATION,
                created_at=now,
                data_origin="SAMPLE",
            ),
            "updated_at": now,
            "updated_by": "system:seed",
            "item_version": 1,
            "destination_id": dest_id,
            "destination_name": "Manali",
            "country": "India",
            "country_code": "IN",
            "state_region": "Himachal Pradesh",
            "region_code": "IN-HP",
            "timezone": "Asia/Kolkata",
            "latitude": Decimal("32.2396"),
            "longitude": Decimal("77.1887"),
            "average_budget": Decimal("4500"),
            "currency": "INR",
            "best_season": {"start_month": 12, "end_month": 2},
            "temperature_range": {"min_c": -8, "max_c": 8},
            "experience_tags": ["snow", "adventure"],
            "source": "ILLUSTRATIVE_SAMPLE",
            "status": "DRAFT",
            "GSI1PK": country_gsi1_pk("IN"),
            "GSI1SK": name_gsi_sk("Manali"),
            "GSI2PK": region_gsi2_pk("IN-HP"),
            "GSI2SK": name_gsi_sk("Manali"),
        }
    )
    repo.destinations_table.put_item(Item=dest_item)

    # 2. Sample Attraction: Solang Valley
    attr_id = "atr_in_solang-valley"
    attr_item = omit_absent(
        {
            **base_item(
                destination_pk(dest_id),
                attraction_sk(attr_id),
                EntityType.ATTRACTION,
                created_at=now,
                data_origin="SAMPLE",
            ),
            "updated_at": now,
            "updated_by": "system:seed",
            "item_version": 1,
            "attraction_id": attr_id,
            "destination_id": dest_id,
            "attraction_name": "Solang Valley",
            "category": "ADVENTURE",
            "latitude": Decimal("32.3162"),
            "longitude": Decimal("77.1569"),
            "estimated_cost": Decimal("500"),
            "currency": "INR",
            "seasonal_availability": {"open_months": [12, 1, 2, 3], "notes": "Illustrative sample"},
            "source": "ILLUSTRATIVE_SAMPLE",
            "status": "DRAFT",
        }
    )
    repo.destinations_table.put_item(Item=attr_item)

    # 3. Sample User (idempotent)
    sample_user_id = "3f9c2b1e-7a4d-4c8e-9b21-5d6e8f0a1c11"
    try:
        repo.create_user_on_first_signin(
            user_id=sample_user_id,
            full_name="Aarav Sharma",
            email="aarav.sample@example.com",
            country="IN",
            preferred_currency="INR",
        )
        user_status = "CREATED"
    except ConflictError:
        user_status = "ALREADY_EXISTS"

    return {
        "destination": dest_id,
        "attraction": attr_id,
        "user": user_status,
    }


if __name__ == "__main__":
    print(seed_development_data())
