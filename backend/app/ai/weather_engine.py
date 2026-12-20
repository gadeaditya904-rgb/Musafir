"""AI Weather Intelligence and What-If Weather Simulation engines."""

import json
from typing import Any, Dict, List, Optional

from backend.app.ai.ai_service import AIService
from backend.app.ai.prompts import SYSTEM_GROUNDING_RULES
from backend.app.ai.response_schemas import (
    AIWeatherAnalyzeRequest,
    AIWeatherAnalyzeResponse,
    AISimulateRequest,
    AISimulateResponse,
)

SCENARIO_DESCRIPTIONS = {
    "heavy_snowfall": "Hypothetical heavy snowfall (25+ cm) with reduced visibility and slippery roads.",
    "blizzard": "Hypothetical severe blizzard with near-zero visibility, high winds, and extreme wind chill.",
    "sudden_temperature_drop": "Hypothetical sudden temperature drop of 10-15°C below seasonal norms.",
    "road_closure": "Hypothetical highway and mountain pass road closure due to snow/landslide.",
    "rainfall": "Hypothetical persistent cold rainfall making outdoor trails muddy and slick.",
    "clear_skies": "Hypothetical clear sunny winter skies with calm winds and good visibility.",
}


class WeatherEngine:
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    def analyze(
        self,
        payload: AIWeatherAnalyzeRequest,
        actual_weather: Optional[Dict[str, Any]],
    ) -> AIWeatherAnalyzeResponse:
        weather_available = bool(actual_weather)
        user_prompt = (
            "Analyze the planned activities against the provided weather data. "
            "If actual_weather is null/empty, clearly state that weather data is unavailable and do NOT invent weather.\n"
            "Return JSON matching:\n"
            "{\n"
            f'  "destination": "{payload.destination}",\n'
            f'  "weather_data_available": {str(weather_available).lower()},\n'
            '  "weather_summary": "string",\n'
            '  "evaluations": [{"activity_title": "string", '
            '"suitability": "Suitable|Caution|Not Recommended", '
            '"reason": "string", "weather_risks": ["string"], '
            '"precautions": ["string"], "alternative_activity": "string or null"}],\n'
            '  "data_source_note": "string"\n'
            "}\n\n"
            f"Destination: {payload.destination}\n"
            f"Actual Weather Data (Open-Meteo): {json.dumps(actual_weather, default=str)}\n"
            f"Activities: {json.dumps([a.model_dump() for a in payload.activities], default=str)}\n"
        )
        result = self.ai.complete_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=user_prompt,
            response_model=AIWeatherAnalyzeResponse,
            temperature=0.3,
        )
        result.weather_data_available = weather_available
        result.actual_weather = actual_weather
        return result

    def simulate(
        self,
        *,
        payload: AISimulateRequest,
        destination: str,
        original_days: List[Dict[str, Any]],
    ) -> AISimulateResponse:
        scenario_desc = SCENARIO_DESCRIPTIONS.get(
            payload.scenario, f"Hypothetical scenario: {payload.scenario}"
        )
        user_prompt = (
            "Run a HYPOTHETICAL what-if weather simulation on the itinerary. "
            "Never present this as a real forecast.\n"
            "Return JSON matching:\n"
            "{\n"
            f'  "trip_id": "{payload.trip_id}",\n'
            '  "is_hypothetical": true,\n'
            '  "label": "HYPOTHETICAL SIMULATION — NOT A REAL FORECAST",\n'
            f'  "scenario": "{payload.scenario}",\n'
            f'  "scenario_description": "{scenario_desc}",\n'
            '  "simulated_days": [{"day_number": 1, "travel_date": "YYYY-MM-DD", "title": "string", '
            '"description": "string", "activities": [{"title": "string", "description": "string", '
            '"category": "string", "start_time": "HH:MM", "end_time": "HH:MM", "location": "string", '
            '"estimated_cost": 0.0, "weather_suitability": "Suitable|Caution|Not Recommended"}]}],\n'
            '  "changes": [{"day_number": 1, "original_activity": "string", "revised_activity": "string", '
            '"change_type": "replaced|preserved|modified", "reason": "string"}],\n'
            '  "recommendations": ["string"]\n'
            "}\n\n"
            f"Destination: {destination}\n"
            f"Target Day: {payload.target_day or 'All days'}\n"
            f"Scenario: {scenario_desc}\n"
            f"Original Itinerary Days: {json.dumps(original_days, default=str)}\n"
        )
        result = self.ai.complete_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=user_prompt,
            response_model=AISimulateResponse,
            temperature=0.35,
        )
        result.is_hypothetical = True
        result.label = "HYPOTHETICAL SIMULATION — NOT A REAL FORECAST"
        result.original_days = original_days

        orig_total = sum(
            float(act.get("estimated_cost", 0) or 0)
            for day in original_days
            for act in (day.get("activities") or [])
        )
        sim_total = sum(
            act.estimated_cost
            for day in result.simulated_days
            for act in day.activities
        )
        result.estimated_budget_impact = round(sim_total - orig_total, 2)
        return result
