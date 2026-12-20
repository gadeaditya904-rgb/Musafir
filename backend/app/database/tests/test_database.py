"""
Database-only unit tests for key construction, validation, Decimal money
serialization, and absent-attribute omission.

Run with:
    python -m pytest backend/app/database/tests/test_database.py
"""

from decimal import Decimal
import unittest

from backend.app.database.keys import (
    activity_sk,
    budget_sk,
    country_gsi1_pk,
    destination_pk,
    email_lock_pk,
    group_member_sk,
    group_pk,
    itinerary_history_sk,
    itinerary_sk,
    name_gsi_sk,
    new_packing_item_id,
    new_trip_id,
    packing_sk,
    region_gsi2_pk,
    trip_gsi1_sk,
    trip_pk,
    user_pk,
    weather_sk,
)
from backend.app.database.models import omit_absent, to_decimal_money


class TestDatabaseKeysAndModels(unittest.TestCase):
    def test_key_formats(self):
        self.assertEqual(user_pk("abc-123"), "USER#abc-123")
        self.assertTrue(email_lock_pk("Test@Example.com").startswith("EMAIL#"))
        self.assertEqual(
            email_lock_pk("Test@Example.com"),
            email_lock_pk("test@example.com"),
        )
        self.assertEqual(group_pk("grp_01"), "GROUP#grp_01")
        self.assertEqual(group_member_sk("u1"), "MEMBER#u1")
        self.assertEqual(trip_pk("trip_01"), "TRIP#trip_01")
        self.assertEqual(trip_gsi1_sk("2026-12-26", "trip_01"), "TRIP#2026-12-26#trip_01")
        self.assertEqual(itinerary_sk(2), "ITIN#D02")
        self.assertEqual(itinerary_history_sk(2, 1), "ITINHIST#D02#0001")
        self.assertEqual(activity_sk(2, "act_01"), "ACT#D02#act_01")
        self.assertEqual(weather_sk("2026-12-27", "2026-12-16T06:00:00Z"), "WX#2026-12-27#2026-12-16T06:00:00Z")
        self.assertEqual(budget_sk(2), "BUDGET#0002")
        self.assertEqual(new_packing_item_id("Thermal Innerwear"), "itm_thermal-innerwear")
        self.assertEqual(packing_sk("itm_thermal-innerwear"), "PACK#itm_thermal-innerwear")
        self.assertEqual(destination_pk("dst_in_manali"), "DEST#dst_in_manali")
        self.assertEqual(country_gsi1_pk("in"), "COUNTRY#IN")
        self.assertEqual(region_gsi2_pk("in-hp"), "REGION#IN-HP")
        self.assertEqual(name_gsi_sk("Solang Valley"), "NAME#solang-valley")

    def test_ulid_trip_id(self):
        tid = new_trip_id()
        self.assertTrue(tid.startswith("trip_"))
        self.assertEqual(len(tid), 31)

    def test_decimal_money(self):
        self.assertEqual(to_decimal_money(35000), Decimal("35000"))
        self.assertEqual(to_decimal_money("123.45"), Decimal("123.45"))
        with self.assertRaises(ValueError):
            to_decimal_money(-1)

    def test_omit_absent(self):
        cleaned = omit_absent({"a": "ok", "b": None, "c": "", "d": [], "e": {"x": None, "y": 1}})
        self.assertEqual(cleaned, {"a": "ok", "d": [], "e": {"y": 1}})


if __name__ == "__main__":
    unittest.main()
