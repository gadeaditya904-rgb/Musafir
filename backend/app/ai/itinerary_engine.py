"""AI-powered itinerary generation and weather-based automatic replanning."""

import json
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from backend.app.ai.ai_service import AIService
from backend.app.ai.prompts import SYSTEM_GROUNDING_RULES
from backend.app.ai.response_schemas import (
    AIItineraryRequest,
    AIItineraryResponse,
    AIReplanResponse,
)


class ItineraryEngine:
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    def generate(
        self,
        payload: AIItineraryRequest,
        weather_data: Optional[List[Dict[str, Any]]] = None,
    ) -> AIItineraryResponse:
        day_dates: List[str] = []
        try:
            d1 = datetime.strptime(payload.start_date[:10], "%Y-%m-%d")
            d2 = datetime.strptime(payload.end_date[:10], "%Y-%m-%d")
            num_days = max(1, min(30, (d2 - d1).days + 1))
            day_dates = [(d1 + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(num_days)]
        except ValueError:
            num_days = 3

        user_prompt = (
            f"Generate EXACTLY {num_days} day(s) of a personalised winter travel itinerary as JSON matching this structure:\n"
            "{\n"
            '  "trip_overview": "string",\n'
            '  "destination_info": "string",\n'
            '  "days": [{"day_number": 1, "travel_date": "YYYY-MM-DD", "title": "string", '
            '"description": "string (include accommodation suggestion, food recommendations, and realistic travel time estimates)", '
            '"activities": [{"title": "string", "description": "string (morning/afternoon/evening schedule & travel time)", '
            '"category": "string", "start_time": "HH:MM", "end_time": "HH:MM", "location": "string", '
            '"estimated_cost": 0.0, "weather_suitability": "Suitable|Caution|Not Recommended"}]}],\n'
            '  "budget_breakdown": {"transport_cost": 0.0, "accommodation_cost": 0.0, '
            '"food_cost": 0.0, "activities_cost": 0.0, "other_cost": 0.0, '
            '"total_estimated_cost": 0.0, "budget_note": "string"},\n'
            '  "travel_recommendations": ["string"],\n'
            '  "weather_suitability_summary": "string",\n'
            '  "safety_recommendations": ["string"]\n'
            "}\n\n"
            f"Starting City: {payload.starting_city}\n"
            f"Destination: {payload.destination}\n"
            f"Dates: {payload.start_date} to {payload.end_date} ({num_days} days; Day Dates: {json.dumps(day_dates)})\n"
            f"Travellers: {payload.travellers}\n"
            f"Total Budget: {payload.total_budget} {payload.currency}\n"
            f"Interests: {', '.join(payload.interests) or 'winter sightseeing'}\n"
            f"Travel Style: {payload.travel_style}\n"
            f"Preferred Activities: {', '.join(payload.preferred_activities) or 'flexible'}\n"
            f"Dietary Preferences: {', '.join(payload.dietary_preferences) or 'none'}\n"
            f"Accessibility Requirements: {', '.join(payload.accessibility_requirements) or 'none'}\n"
            f"Available Weather Data: {json.dumps(weather_data or [], default=str)}\n\n"
            "Keep total_estimated_cost within the user's budget, or clearly explain any difference in budget_note."
        )
        result = self.ai.complete_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=user_prompt,
            response_model=AIItineraryResponse,
            temperature=0.4,
        )
        # Ensure backend-computed total matches breakdown components
        b = result.budget_breakdown
        b.total_estimated_cost = round(
            b.transport_cost + b.accommodation_cost + b.food_cost + b.activities_cost + b.other_cost,
            2,
        )
        return result

    def replan(
        self,
        *,
        trip_id: str,
        destination: str,
        original_days: List[Dict[str, Any]],
        weather_data: List[Dict[str, Any]],
        reason: Optional[str] = None,
    ) -> AIReplanResponse:
        user_prompt = (
            "Evaluate the existing itinerary against the actual weather data and generate a revised "
            "itinerary that replaces weather-affected outdoor activities with safer/indoor alternatives "
            "while preserving unaffected activities.\n"
            "Return JSON matching:\n"
            "{\n"
            f'  "trip_id": "{trip_id}",\n'
            '  "requires_confirmation": true,\n'
            '  "weather_summary": "string",\n'
            '  "revised_days": [{"day_number": 1, "travel_date": "YYYY-MM-DD", "title": "string", '
            '"description": "string", "activities": [{"title": "string", "description": "string", '
            '"category": "string", "start_time": "HH:MM", "end_time": "HH:MM", "location": "string", '
            '"estimated_cost": 0.0, "weather_suitability": "Suitable|Caution|Not Recommended"}]}],\n'
            '  "changes": [{"day_number": 1, "original_activity": "string", "revised_activity": "string", '
            '"change_type": "replaced|preserved|modified", "reason": "string"}]\n'
            "}\n\n"
            f"Destination: {destination}\n"
            f"Replan Reason: {reason or 'Weather-based optimization'}\n"
            f"Actual Weather Data: {json.dumps(weather_data, default=str)}\n"
            f"Original Itinerary Days: {json.dumps(original_days, default=str)}\n"
        )
        result = self.ai.complete_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=user_prompt,
            response_model=AIReplanResponse,
            temperature=0.3,
        )
        result.trip_id = trip_id
        result.requires_confirmation = True
        result.original_days = original_days

        # Backend-computed budget totals
        orig_total = sum(
            float(act.get("estimated_cost", 0) or 0)
            for day in original_days
            for act in (day.get("activities") or [])
        )
        rev_total = sum(
            act.estimated_cost
            for day in result.revised_days
            for act in day.activities
        )
        result.original_estimated_budget = round(orig_total, 2)
        result.revised_estimated_budget = round(rev_total, 2)
        result.budget_difference = round(rev_total - orig_total, 2)
        return result
