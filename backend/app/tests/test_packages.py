"""Tests for AI Travel Package Brochure Generator, PDF export, and persistence."""

from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.app.ai.brochure_pdf import generate_brochure_pdf
from backend.app.ai.destination_themes import resolve_destination_theme
from backend.app.ai.package_engine import PackageEngine
from backend.app.ai.package_schemas import AIPackageGenerateRequest, TravelPackageBrochure
from backend.app.core.config import Settings
from backend.app.main import create_app


def _sample_request(destination: str = "Kashmir", nights: int = 8, days: int = 9) -> AIPackageGenerateRequest:
    return AIPackageGenerateRequest(
        starting_city="Mumbai",
        destination=destination,
        departure_date="2026-12-20",
        return_date="2026-12-28",
        nights=nights,
        days=days,
        adults=2,
        children=2,
        total_travellers=4,
        total_budget=160000,
        currency="INR",
        budget_category="Standard",
        accommodation_type="3-Star Hotel & Houseboat",
        transportation_type="Private AC Innova",
        food_preferences="Breakfast & Dinner (MAP)",
        travel_type="Family",
        preferred_activities=["Gondola / Cable Car", "Shikara / Boat Ride"],
        experiences=["Mountains", "Snowfall", "Lakes", "Sightseeing"],
        special_requirements="Include Gulmarg, Sonamarg, Pahalgam and Srinagar.",
    )


def _mock_ai_raw(destination: str = "Kashmir", nights: int = 8, days: int = 9) -> dict:
    itinerary = []
    for d in range(1, days + 1):
        itinerary.append({
            "day_number": d,
            "date": f"2026-12-{19 + d:02d}",
            "title": f"Day {d} in {destination}",
            "description": f"Scenic winter exploration of {destination} on day {d}.",
            "morning_activities": ["Breakfast and morning sightseeing"],
            "afternoon_activities": ["Valley tour and local lunch"],
            "evening_activities": ["Market stroll and leisure"],
            "places_to_visit": ["Dal Lake", "Gulmarg"] if "Kashmir" in destination else ["Local Landmark"],
            "transportation": "Private AC Vehicle",
            "meals": "Breakfast & Dinner",
            "accommodation": "3-Star Hotel (subject to availability)",
            "additional_activity_costs": ["Optional Gondola ride: ~INR 900 est."],
            "weather_precautions": "Carry thermal layers and waterproof shoes.",
            "image_query": destination,
        })

    return {
        "overview": {
            "package_title": f"{destination} Winter Wonderland - {nights} Nights / {days} Days",
            "tagline": f"Snow-kissed valleys and warm hospitality in {destination}",
            "destination": destination,
            "destination_introduction": f"Experience the winter magic of {destination}.",
            "duration_label": f"{nights} Nights / {days} Days",
            "nights": nights,
            "days": days,
            "departure_date": "2026-12-20",
            "return_date": "2026-12-28",
            "starting_city": "Mumbai",
            "adults": 2,
            "children": 2,
            "total_travellers": 4,
            "travel_type": "Family",
            "budget_category": "Standard",
            "package_highlights": ["Scenic valley transfers", "Guided winter sightseeing"],
            "best_experiences": ["Snowfall viewpoints", "Local cuisine"],
            "best_time_to_visit": "December to February for snow; April to June for meadows.",
        },
        "destination_info": {
            "about": f"{destination} is renowned for winter landscapes.",
            "famous_attractions": [
                {"name": "Dal Lake", "description": "Iconic lake with Shikara rides.", "highlight": "Houseboats"}
            ],
            "popular_activities": ["Shikara Ride", "Snow Sledging"],
            "local_culture": "Rich handicrafts and warm hospitality.",
            "famous_food": ["Rogan Josh", "Kahwa Tea", "Dum Aloo"],
            "important_travel_info": ["Carry valid photo ID."],
            "recommended_places": ["Srinagar", "Gulmarg", "Pahalgam", "Sonamarg"],
        },
        "itinerary": itinerary,
        "pricing": {
            "currency": "INR",
            "is_estimated": True,
            "user_budget": 160000,
            "total_package_cost": 0,
            "cost_per_person": 0,
            "double_sharing_price": 0,
            "triple_sharing_price": 0,
            "estimates": {
                "transportation": 32000,
                "accommodation": 56000,
                "food": 24000,
                "activities": 18000,
                "taxes_and_charges": 10000,
            },
            "cost_breakdown_rows": [
                {"item": "Transportation & Transfers", "estimated_cost": 32000, "notes": "Private Innova"},
                {"item": "Accommodation", "estimated_cost": 56000, "notes": "8 nights MAP"},
                {"item": "Meals & Dining", "estimated_cost": 24000, "notes": "Breakfast & Dinner"},
                {"item": "Sightseeing & Activities", "estimated_cost": 18000, "notes": "Indicative"},
                {"item": "Estimated Taxes", "estimated_cost": 10000, "notes": "Indicative GST"},
            ],
        },
        "payment_schedule": {
            "is_suggested": True,
            "custom_notes": "",
            "installments": [
                {"stage": "First Installment", "percentage": 25, "amount": 0, "due_timing": "At booking"},
                {"stage": "Second Installment", "percentage": 25, "amount": 0, "due_timing": "45 days prior"},
                {"stage": "Third Installment", "percentage": 25, "amount": 0, "due_timing": "21 days prior"},
                {"stage": "Final Balance", "percentage": 25, "amount": 0, "due_timing": "7 days prior"},
            ],
        },
        "inclusions": ["8 Nights Accommodation", "Daily Breakfast & Dinner", "Private AC Vehicle"],
        "exclusions": ["Airfare / Train tickets", "Travel Insurance", "Personal expenses"],
        "terms_and_conditions": {
            "booking_conditions": ["Rates are indicative and subject to availability."],
            "availability_conditions": ["Hotel rooms subject to confirmation."],
            "checkin_checkout_info": ["Standard check-in 14:00, check-out 11:00."],
            "weather_related_changes": ["Itinerary may adapt to snowfall or road closures."],
            "transportation_conditions": ["AC may be switched off in steep hill climbs."],
            "hotel_policies": ["Valid government ID required at check-in."],
            "safety_precautions": ["Follow local guide instructions in snow zones."],
            "cancellation_policy": ["Subject to travel provider confirmation."],
            "refund_policy": ["Subject to travel provider confirmation."],
        },
        "weather_and_travel_info": {
            "live_forecast_available": False,
            "live_forecast_summary": "Live forecast unavailable beyond 16-day window.",
            "seasonal_expectations": "Cold winter temperatures (-2°C to 8°C) with snow in higher reaches.",
            "recommended_clothing": ["Heavy down jacket", "Thermal innerwear", "Waterproof snow boots"],
            "packing_checklist": ["Thermals", "Gloves", "Sunglasses", "Sunscreen"],
            "travel_precautions": ["Keep buffer time for mountain roads."],
            "bad_weather_alternatives": ["Local handicraft museum & indoor heritage cafes."],
        },
    }


def test_destination_themes_differ_by_destination():
    kashmir = resolve_destination_theme("Kashmir")
    goa = resolve_destination_theme("Goa")
    rajasthan = resolve_destination_theme("Rajasthan")
    manali = resolve_destination_theme("Manali")

    assert kashmir.primary_hex != goa.primary_hex
    assert goa.primary_hex != rajasthan.primary_hex
    assert manali.primary_hex != rajasthan.primary_hex


def test_package_engine_reconciles_pricing_and_generates_pdf():
    req = _sample_request("Kashmir", nights=8, days=9)
    raw = _mock_ai_raw("Kashmir", nights=8, days=9)

    with patch("backend.app.ai.package_engine._fetch_live_weather", return_value=None), \
         patch("backend.app.ai.ai_service.AIService.complete_raw_json", return_value=raw), \
         patch("backend.app.ai.brochure_pdf._fetch_image_bytes") as mock_img:
        from backend.app.ai.brochure_pdf import _generate_fallback_banner
        mock_img.return_value = _generate_fallback_banner("Kashmir", "#1B4965", "#1E5631")

        brochure = PackageEngine().generate(req)
        assert brochure.pricing.total_package_cost == 140000.0
        assert brochure.pricing.cost_per_person == 35000.0
        assert brochure.pricing.budget_fit_status == "Within Budget"
        assert sum(i.amount for i in brochure.payment_schedule.installments) == 140000.0
        assert "confirmation by the travel provider" in brochure.terms_and_conditions.provider_confirmation_note

        pdf_bytes = generate_brochure_pdf(brochure)
        assert pdf_bytes.startswith(b"%PDF-")
        assert len(pdf_bytes) > 15000


def test_missing_ai_key_returns_503():
    app = create_app()
    client = TestClient(app)
    no_ai_settings = Settings(AI_API_KEY="", COGNITO_USER_POOL_ID="", COGNITO_CLIENT_ID="")

    with patch("backend.app.ai.ai_service.get_settings", return_value=no_ai_settings):
        resp = client.post("/api/ai/packages/generate", json=_sample_request().model_dump())
        assert resp.status_code == 503


def test_package_api_endpoints_and_pdf_filename():
    app = create_app()
    client = TestClient(app)
    raw = _mock_ai_raw("Kashmir", nights=8, days=9)

    with patch("backend.app.ai.package_engine._fetch_live_weather", return_value=None), \
         patch("backend.app.ai.ai_service.AIService.complete_raw_json", return_value=raw), \
         patch("backend.app.ai.brochure_pdf._fetch_image_bytes") as mock_img:
        from backend.app.ai.brochure_pdf import _generate_fallback_banner
        mock_img.return_value = _generate_fallback_banner("Kashmir", "#1B4965", "#1E5631")

        gen_resp = client.post("/api/ai/packages/generate?save=true", json=_sample_request().model_dump())
        assert gen_resp.status_code == 200
        data = gen_resp.json()
        pkg_id = data["package_id"]
        assert pkg_id.startswith("pkg_")

        pdf_resp = client.post("/api/ai/packages/pdf", json=data)
        assert pdf_resp.status_code == 200
        assert pdf_resp.headers["content-type"] == "application/pdf"
        assert "WinterTrip_Kashmir_8Nights_9Days.pdf" in pdf_resp.headers["content-disposition"]
        assert pdf_resp.content.startswith(b"%PDF-")

        list_resp = client.get("/api/ai/packages")
        assert list_resp.status_code == 200
        assert any(p["package_id"] == pkg_id for p in list_resp.json())

        del_resp = client.delete(f"/api/ai/packages/{pkg_id}")
        assert del_resp.status_code == 200
        assert del_resp.json()["deleted"] is True
