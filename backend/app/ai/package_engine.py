"""AI Travel Package Brochure generation engine for MUSAFIR."""

import json
import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from backend.app.ai.ai_service import AIService
from backend.app.ai.destination_themes import resolve_destination_theme
from backend.app.ai.package_schemas import (
    AIPackageGenerateRequest,
    PackageDayPlan,
    TravelPackageBrochure,
)
from backend.app.ai.prompts import SYSTEM_GROUNDING_RULES
from backend.app.integrations.open_meteo import OpenMeteoClient

logger = logging.getLogger(__name__)


def _compute_day_dates(departure_date: str, num_days: int) -> List[str]:
    try:
        start = datetime.strptime(departure_date[:10], "%Y-%m-%d")
        return [(start + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(num_days)]
    except ValueError:
        return [f"Day {i + 1}" for i in range(num_days)]


_GEOCODE_CITY_ALIASES = {
    "kashmir": "Srinagar",
    "jammu and kashmir": "Srinagar",
    "ladakh": "Leh",
    "spiti": "Kaza",
    "spiti valley": "Kaza",
    "sikkim": "Gangtok",
    "coorg": "Madikeri",
    "andaman": "Port Blair",
}


def _as_str(val: Any, default: str = "") -> str:
    if val is None:
        return default
    if isinstance(val, list):
        return ", ".join(str(x).strip() for x in val if x is not None and str(x).strip()) or default
    if isinstance(val, dict):
        return ", ".join(f"{k}: {v}" for k, v in val.items() if v is not None) or default
    return str(val).strip() or default


def _as_str_list(val: Any) -> List[str]:
    if val is None:
        return []
    if isinstance(val, str):
        return [val.strip()] if val.strip() else []
    if isinstance(val, list):
        out: List[str] = []
        for item in val:
            if isinstance(item, dict):
                text = item.get("title") or item.get("name") or item.get("activity") or ", ".join(f"{k}: {v}" for k, v in item.items())
                if text:
                    out.append(str(text).strip())
            elif item is not None and str(item).strip():
                out.append(str(item).strip())
        return out
    return [str(val).strip()]


def _normalize_day_dict(d: Dict[str, Any], idx: int, day_dates: List[str]) -> Dict[str, Any]:
    day_num = d.get("day_number") or d.get("day") or (idx + 1)
    try:
        day_num = max(1, int(day_num))
    except (TypeError, ValueError):
        day_num = idx + 1

    title = _as_str(
        d.get("title") or d.get("heading") or d.get("route") or d.get("name") or d.get("theme"),
        default=f"Day {day_num} Exploration",
    )
    description = _as_str(
        d.get("description") or d.get("summary") or d.get("overview") or d.get("notes"),
        default=title,
    )
    default_date = day_dates[idx] if idx < len(day_dates) else ""
    return {
        "day_number": day_num,
        "date": _as_str(d.get("date"), default=default_date),
        "title": title,
        "description": description,
        "morning_activities": _as_str_list(d.get("morning_activities") or d.get("morning")),
        "afternoon_activities": _as_str_list(d.get("afternoon_activities") or d.get("afternoon")),
        "evening_activities": _as_str_list(d.get("evening_activities") or d.get("evening")),
        "places_to_visit": _as_str_list(d.get("places_to_visit") or d.get("places") or d.get("highlights")),
        "transportation": _as_str(d.get("transportation") or d.get("transport")),
        "meals": _as_str(d.get("meals")),
        "accommodation": _as_str(d.get("accommodation") or d.get("stay") or d.get("hotel")),
        "additional_activity_costs": _as_str_list(d.get("additional_activity_costs") or d.get("optional_costs")),
        "weather_precautions": _as_str(d.get("weather_precautions") or d.get("weather_note")),
        "image_query": _as_str(d.get("image_query")),
    }


def _fetch_live_weather(destination: str, departure_date: str) -> Optional[Dict[str, Any]]:
    try:
        query = _GEOCODE_CITY_ALIASES.get(destination.strip().lower(), destination)
        client = OpenMeteoClient()
        coords = client.geocode(query)
        forecast = client.fetch_daily_forecast(
            latitude=coords["latitude"],
            longitude=coords["longitude"],
            forecast_date=departure_date[:10],
        )
        if forecast:
            forecast["resolved_location"] = coords.get("name", query)
            forecast["country"] = coords.get("country", "")
        return forecast
    except Exception as exc:
        logger.info("Open-Meteo live forecast unavailable for %s: %s", destination, type(exc).__name__)
        return None


class PackageEngine:
    """Generates complete, agency-grade travel package brochures using the configured LLM."""

    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    def generate(self, payload: AIPackageGenerateRequest) -> TravelPackageBrochure:
        live_weather = _fetch_live_weather(payload.destination, payload.departure_date)
        day_dates = _compute_day_dates(payload.departure_date, payload.days)
        theme_media = resolve_destination_theme(payload.destination)

        system_prompt = (
            f"{SYSTEM_GROUNDING_RULES}\n"
            "You are also a senior tour package designer creating a comprehensive, realistic, "
            "travel-agency-quality tour brochure. Avoid unrealistic travel schedules. "
            "Do NOT invent confirmed hotel bookings, transport reservations, ticket availability, "
            "or legally binding refund/cancellation policies."
        )

        user_prompt = (
            "Create a complete, detailed, agency-grade Travel Package Brochure in valid JSON.\n"
            f"IMPORTANT: Generate EXACTLY {payload.days} day objects in `itinerary` (Day 1 through Day {payload.days}).\n"
            "Use the exact JSON structure below:\n"
            "{\n"
            '  "overview": {\n'
            '    "package_title": "string (e.g. Kashmir Winter Wonderland - 8 Nights / 9 Days)",\n'
            '    "tagline": "string (evocative travel brochure tagline)",\n'
            f'    "destination": "{payload.destination}",\n'
            '    "destination_introduction": "string (2-3 rich sentences)",\n'
            f'    "duration_label": "{payload.nights} Nights / {payload.days} Days",\n'
            f'    "nights": {payload.nights},\n'
            f'    "days": {payload.days},\n'
            f'    "departure_date": "{payload.departure_date}",\n'
            f'    "return_date": "{payload.return_date}",\n'
            f'    "starting_city": "{payload.starting_city}",\n'
            f'    "adults": {payload.adults},\n'
            f'    "children": {payload.children},\n'
            f'    "total_travellers": {payload.total_travellers},\n'
            f'    "travel_type": "{payload.travel_type}",\n'
            f'    "budget_category": "{payload.budget_category}",\n'
            '    "package_highlights": ["string (5-7 bullet highlights)"],\n'
            '    "best_experiences": ["string (4-6 signature experiences)"],\n'
            '    "best_time_to_visit": "string"\n'
            '  },\n'
            '  "destination_info": {\n'
            '    "about": "string (rich 3-4 sentence destination overview)",\n'
            '    "famous_attractions": [{"name": "string", "description": "string", "highlight": "string"}],\n'
            '    "popular_activities": ["string"],\n'
            '    "local_culture": "string",\n'
            '    "famous_food": ["string"],\n'
            '    "important_travel_info": ["string"],\n'
            '    "recommended_places": ["string"]\n'
            '  },\n'
            '  "itinerary": [\n'
            '    {\n'
            '      "day_number": 1,\n'
            '      "date": "YYYY-MM-DD",\n'
            '      "title": "string (e.g. Mumbai to Jammu / Srinagar Arrival)",\n'
            '      "description": "string (realistic narrative of the day)",\n'
            '      "morning_activities": ["string"],\n'
            '      "afternoon_activities": ["string"],\n'
            '      "evening_activities": ["string"],\n'
            '      "places_to_visit": ["string"],\n'
            '      "transportation": "string",\n'
            '      "meals": "string (e.g. Dinner included / Breakfast & Dinner)",\n'
            '      "accommodation": "string (e.g. Comfortable 3-Star Hotel in Srinagar - subject to availability)",\n'
            '      "additional_activity_costs": ["string (clearly marked as estimated, e.g. Gondola Phase 1: ~INR 800-1000 est.)"],\n'
            '      "weather_precautions": "string",\n'
            '      "image_query": "string (landmark name for this day)"\n'
            '    }\n'
            '  ],\n'
            '  "pricing": {\n'
            f'    "currency": "{payload.currency}",\n'
            '    "is_estimated": true,\n'
            '    "pricing_disclaimer": "All prices shown are AI-estimated indicative rates and are subject to supplier confirmation.",\n'
            f'    "user_budget": {payload.total_budget},\n'
            '    "total_package_cost": 0.0,\n'
            '    "cost_per_person": 0.0,\n'
            '    "double_sharing_price": 0.0,\n'
            '    "triple_sharing_price": 0.0,\n'
            '    "group_package_price": 0.0,\n'
            '    "budget_fit_status": "Within Budget",\n'
            '    "budget_fit_note": "string",\n'
            '    "estimates": {\n'
            '      "transportation": 0.0,\n'
            '      "accommodation": 0.0,\n'
            '      "food": 0.0,\n'
            '      "activities": 0.0,\n'
            '      "taxes_and_charges": 0.0\n'
            '    },\n'
            '    "cost_breakdown_rows": [\n'
            '      {"item": "Transportation & Transfers", "estimated_cost": 0.0, "notes": "string"},\n'
            '      {"item": "Accommodation", "estimated_cost": 0.0, "notes": "string"},\n'
            '      {"item": "Meals & Dining", "estimated_cost": 0.0, "notes": "string"},\n'
            '      {"item": "Sightseeing & Activities", "estimated_cost": 0.0, "notes": "string"},\n'
            '      {"item": "Estimated Taxes & Service Charges", "estimated_cost": 0.0, "notes": "string"}\n'
            '    ]\n'
            '  },\n'
            '  "payment_schedule": {\n'
            '    "is_suggested": true,\n'
            '    "disclaimer": "Suggested payment schedule — indicative only, subject to travel provider confirmation. No payments have been received.",\n'
            '    "custom_notes": "string",\n'
            '    "installments": [\n'
            '      {"stage": "First Installment (Booking Token)", "percentage": 25, "amount": 0.0, "due_timing": "At booking confirmation", "notes": "Suggested"},\n'
            '      {"stage": "Second Installment", "percentage": 25, "amount": 0.0, "due_timing": "45 days prior to departure", "notes": "Suggested"},\n'
            '      {"stage": "Third Installment", "percentage": 25, "amount": 0.0, "due_timing": "21 days prior to departure", "notes": "Suggested"},\n'
            '      {"stage": "Final Balance", "percentage": 25, "amount": 0.0, "due_timing": "7 days prior to departure", "notes": "Suggested"}\n'
            '    ]\n'
            '  },\n'
            '  "inclusions": ["string (based strictly on user selections)"],\n'
            '  "exclusions": ["string (flights/train if not included, insurance, personal expenses, optional activities, entry fees if not included)"],\n'
            '  "terms_and_conditions": {\n'
            '    "provider_confirmation_note": "Terms and conditions are subject to confirmation by the travel provider.",\n'
            '    "booking_conditions": ["string"],\n'
            '    "availability_conditions": ["string"],\n'
            '    "checkin_checkout_info": ["string"],\n'
            '    "weather_related_changes": ["string"],\n'
            '    "transportation_conditions": ["string"],\n'
            '    "hotel_policies": ["string"],\n'
            '    "safety_precautions": ["string"],\n'
            '    "cancellation_policy": ["Subject to travel provider confirmation."],\n'
            '    "refund_policy": ["Subject to travel provider confirmation."]\n'
            '  },\n'
            '  "weather_and_travel_info": {\n'
            f'    "live_forecast_available": {str(bool(live_weather)).lower()},\n'
            '    "live_forecast_summary": "string",\n'
            '    "seasonal_expectations": "string",\n'
            '    "recommended_clothing": ["string"],\n'
            '    "packing_checklist": ["string"],\n'
            '    "travel_precautions": ["string"],\n'
            '    "bad_weather_alternatives": ["string"]\n'
            '  }\n'
            "}\n\n"
            "USER REQUIREMENTS:\n"
            f"- Starting City: {payload.starting_city}\n"
            f"- Destination: {payload.destination}\n"
            f"- Dates: {payload.departure_date} to {payload.return_date} ({payload.nights} Nights / {payload.days} Days)\n"
            f"- Day Dates: {json.dumps(day_dates)}\n"
            f"- Travellers: {payload.total_travellers} total ({payload.adults} Adults, {payload.children} Children)\n"
            f"- Travel Type: {payload.travel_type}\n"
            f"- Total Budget: {payload.total_budget} {payload.currency} ({payload.budget_category} category)\n"
            f"- Accommodation Preference: {payload.accommodation_type}\n"
            f"- Transportation Preference: {payload.transportation_type}\n"
            f"- Food Preference: {payload.food_preferences}\n"
            f"- Preferred Activities: {', '.join(payload.preferred_activities) or 'Standard sightseeing & local exploration'}\n"
            f"- Selected Destination Experiences: {', '.join(payload.experiences) or 'General winter experiences'}\n"
            f"- Special Requirements: {payload.special_requirements or 'None specified'}\n"
            f"- Custom Payment Terms Request: {payload.custom_payment_terms or 'Use standard 4-installment suggested schedule'}\n"
            f"- Live Open-Meteo Forecast Data (null if outside forecast window): {json.dumps(live_weather, default=str)}\n"
        )

        raw = self.ai.complete_raw_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=0.35,
            timeout_seconds=75,
        )

        # Normalize alternate itinerary key names and sanitize LLM list elements
        if not raw.get("itinerary"):
            raw["itinerary"] = raw.get("days") or raw.get("day_wise_itinerary") or []
        raw["itinerary"] = [
            _normalize_day_dict(d, idx, day_dates)
            for idx, d in enumerate(raw.get("itinerary") or [])
            if isinstance(d, dict)
        ]

        if isinstance(raw.get("pricing"), dict):
            rows = raw["pricing"].get("cost_breakdown_rows")
            if isinstance(rows, list):
                raw["pricing"]["cost_breakdown_rows"] = [r for r in rows if isinstance(r, dict)]
        if isinstance(raw.get("payment_schedule"), dict):
            insts = raw["payment_schedule"].get("installments")
            if isinstance(insts, list):
                raw["payment_schedule"]["installments"] = [i for i in insts if isinstance(i, dict)]
        if isinstance(raw.get("destination_info"), dict):
            atts = raw["destination_info"].get("famous_attractions")
            if isinstance(atts, list):
                raw["destination_info"]["famous_attractions"] = [a for a in atts if isinstance(a, dict)]

        # Inject backend-verified metadata, theme, and weather
        raw["request_summary"] = payload.model_dump()
        raw["theme_and_media"] = theme_media.model_dump()

        if "weather_and_travel_info" not in raw or not isinstance(raw["weather_and_travel_info"], dict):
            raw["weather_and_travel_info"] = {}
        raw["weather_and_travel_info"]["live_forecast_available"] = bool(live_weather)
        raw["weather_and_travel_info"]["live_forecast_data"] = live_weather

        brochure = TravelPackageBrochure.model_validate(raw)
        if len(brochure.itinerary) < payload.days:
            logger.info(
                "Package brochure returned %d/%d days; fetching complete day-wise itinerary",
                len(brochure.itinerary),
                payload.days,
            )
            brochure = self.regenerate_itinerary_only(
                brochure,
                instruction=f"Generate ALL {payload.days} days (Day 1 through Day {payload.days}) for {payload.destination}.",
            )
        return self._reconcile_calculations(brochure, payload, day_dates)

    def regenerate_itinerary_only(
        self,
        brochure: TravelPackageBrochure,
        instruction: str = "",
    ) -> TravelPackageBrochure:
        """Regenerate only the day-wise itinerary while preserving user preferences."""
        req_data = brochure.request_summary or {}
        days_count = brochure.overview.days
        day_dates = _compute_day_dates(brochure.overview.departure_date, days_count)

        prompt = (
            f"Regenerate the {days_count}-day itinerary for {brochure.overview.destination} "
            f"(from {brochure.overview.starting_city}, {brochure.overview.departure_date} to {brochure.overview.return_date}).\n"
            "Keep travel schedules realistic and never invent confirmed bookings.\n"
            'Return JSON: {"itinerary": [{"day_number": 1, "date": "YYYY-MM-DD", "title": "string", '
            '"description": "string", "morning_activities": ["string"], "afternoon_activities": ["string"], '
            '"evening_activities": ["string"], "places_to_visit": ["string"], "transportation": "string", '
            '"meals": "string", "accommodation": "string", "additional_activity_costs": ["string"], '
            '"weather_precautions": "string", "image_query": "string"}]}\n'
            f"Generate ALL {days_count} days. Ensure `meals` is a single string, not a list.\n"
            f"Day Dates: {json.dumps(day_dates)}\n"
            f"Travel Type: {brochure.overview.travel_type}, Budget Category: {brochure.overview.budget_category}\n"
            f"Preferences: {json.dumps(req_data, default=str)}\n"
            f"Refinement Instruction: {instruction or 'Offer a fresh, well-paced alternative route and activity mix.'}\n"
        )
        raw = self.ai.complete_raw_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=prompt,
            temperature=0.45,
            timeout_seconds=60,
        )
        raw_days = raw.get("itinerary") or raw.get("days") or []
        new_days = [
            PackageDayPlan.model_validate(_normalize_day_dict(d, idx, day_dates))
            for idx, d in enumerate(raw_days)
            if isinstance(d, dict)
        ]
        if new_days:
            for idx, day in enumerate(new_days):
                if idx < len(day_dates) and not day.date:
                    day.date = day_dates[idx]
            brochure.itinerary = new_days
        return brochure

    def _reconcile_calculations(
        self,
        brochure: TravelPackageBrochure,
        payload: AIPackageGenerateRequest,
        day_dates: List[str],
    ) -> TravelPackageBrochure:
        """Ensure all pricing, per-person, sharing, and installment math is exact in backend."""
        # Ensure day dates are populated
        for idx, day in enumerate(brochure.itinerary):
            if idx < len(day_dates):
                day.date = day.date or day_dates[idx]

        # Recompute total from estimates or breakdown rows
        p = brochure.pricing
        est = p.estimates or {}
        est_sum = sum(float(v or 0) for v in est.values())
        rows_sum = sum(float(r.estimated_cost or 0) for r in p.cost_breakdown_rows)

        if rows_sum > 0:
            total_cost = round(rows_sum, 2)
        elif est_sum > 0:
            total_cost = round(est_sum, 2)
        else:
            total_cost = round(float(p.total_package_cost or payload.total_budget), 2)

        travellers = max(1, payload.total_travellers)
        per_person = round(total_cost / travellers, 2)

        p.currency = payload.currency
        p.is_estimated = True
        p.user_budget = round(payload.total_budget, 2)
        p.total_package_cost = total_cost
        p.cost_per_person = per_person
        p.double_sharing_price = round(per_person, 2) if p.double_sharing_price <= 0 else round(p.double_sharing_price, 2)
        p.triple_sharing_price = round(per_person * 0.9, 2) if p.triple_sharing_price <= 0 else round(p.triple_sharing_price, 2)
        if travellers >= 4:
            p.group_package_price = round(total_cost, 2)

        diff = total_cost - payload.total_budget
        if diff <= 0:
            p.budget_fit_status = "Within Budget"
            p.budget_fit_note = (
                f"Estimated package cost ({payload.currency} {total_cost:,.0f}) fits within your "
                f"target budget ({payload.currency} {payload.total_budget:,.0f})."
            )
        elif diff <= payload.total_budget * 0.12:
            p.budget_fit_status = "Slightly Above Budget"
            p.budget_fit_note = (
                f"Estimated cost is {payload.currency} {diff:,.0f} above your target budget; "
                "adjusting hotel tier or optional activities can bring it within budget."
            )
        else:
            p.budget_fit_status = "Above Budget"
            p.budget_fit_note = (
                f"Estimated cost exceeds your target budget by {payload.currency} {diff:,.0f}. "
                "Consider a more economical hotel or shared transport option."
            )

        # Recompute installment amounts from percentages (populate standard 4-stage if omitted)
        sched = brochure.payment_schedule
        sched.is_suggested = True
        if not sched.installments:
            from backend.app.ai.package_schemas import PaymentInstallment
            sched.installments = [
                PaymentInstallment(stage="First Installment (Booking Token)", percentage=25, due_timing="At booking confirmation", notes="Suggested"),
                PaymentInstallment(stage="Second Installment", percentage=25, due_timing="45 days prior to departure", notes="Suggested"),
                PaymentInstallment(stage="Third Installment", percentage=25, due_timing="21 days prior to departure", notes="Suggested"),
                PaymentInstallment(stage="Final Balance", percentage=25, due_timing="7 days prior to departure", notes="Suggested"),
            ]
        total_pct = sum(i.percentage for i in sched.installments) or 100.0
        for inst in sched.installments:
            inst.amount = round(total_cost * (inst.percentage / total_pct), 2)

        # Populate fallback breakdown rows / inclusions / terms if LLM omitted them
        if not p.cost_breakdown_rows:
            from backend.app.ai.package_schemas import CostBreakdownRow
            p.cost_breakdown_rows = [
                CostBreakdownRow(item="Transportation & Transfers", estimated_cost=round(total_cost * 0.25, 2), notes=payload.transportation_type),
                CostBreakdownRow(item="Accommodation", estimated_cost=round(total_cost * 0.40, 2), notes=payload.accommodation_type),
                CostBreakdownRow(item="Meals & Dining", estimated_cost=round(total_cost * 0.15, 2), notes=payload.food_preferences),
                CostBreakdownRow(item="Sightseeing & Activities", estimated_cost=round(total_cost * 0.15, 2), notes="Indicative estimates"),
                CostBreakdownRow(item="Estimated Taxes & Service Charges", estimated_cost=round(total_cost * 0.05, 2), notes="Indicative"),
            ]
        if not brochure.inclusions:
            brochure.inclusions = [
                f"{payload.nights} Nights Accommodation ({payload.accommodation_type})",
                f"Meal Plan: {payload.food_preferences}",
                f"Transfers & Sightseeing: {payload.transportation_type}",
            ]
        if not brochure.exclusions:
            brochure.exclusions = [
                "Airfare / Rail tickets unless explicitly included",
                "Personal expenses, tips, and travel insurance",
                "Optional adventure activities & monument entry fees",
            ]

        tc = brochure.terms_and_conditions
        tc.provider_confirmation_note = (
            "Terms and conditions are subject to confirmation by the travel provider."
        )
        if not tc.booking_conditions:
            tc.booking_conditions = ["All rates and itineraries are indicative and subject to availability at booking."]
        if not tc.cancellation_policy:
            tc.cancellation_policy = ["Subject to travel provider confirmation."]
        if not tc.refund_policy:
            tc.refund_policy = ["Subject to travel provider confirmation."]
        return brochure
