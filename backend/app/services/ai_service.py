"""AI itinerary generation service behind a clean provider interface."""

import json
import logging
from typing import Any, Dict, List, Optional

import httpx

from backend.app.core.config import Settings, get_settings
from backend.app.core.exceptions import AppError, ServiceUnavailableError

logger = logging.getLogger(__name__)


class AIItineraryService:
    def __init__(self, settings: Optional[Settings] = None):
        self.settings = settings or get_settings()

    def _require_configured(self) -> None:
        if not self.settings.ai_configured:
            raise ServiceUnavailableError(
                "AI itinerary provider is not configured. Set AI_API_KEY."
            )

    def generate_itinerary(
        self,
        *,
        destination_name: str,
        starting_city: str,
        start_date: str,
        end_date: str,
        travellers: int,
        total_budget: float,
        currency: str,
        interests: List[str],
        weather_summary: Optional[List[Dict[str, Any]]] = None,
        attractions: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        self._require_configured()

        prompt = (
            "Generate a winter travel itinerary as valid JSON with keys: "
            "'days' (list of {day_number, travel_date, title, description, activities: "
            "[{title, category, start_time, end_time, location, estimated_cost, weather_suitability}]}), "
            "and 'budget_breakdown' ({transport_cost, accommodation_cost, food_cost, activities_cost, other_cost}). "
            f"Destination: {destination_name}. Starting city: {starting_city}. "
            f"Dates: {start_date} to {end_date}. Travellers: {travellers}. "
            f"Budget: {total_budget} {currency}. Interests: {', '.join(interests) or 'general'}. "
            f"Weather: {json.dumps(weather_summary or [], default=str)}. "
            f"Attractions: {json.dumps((attractions or [])[:10], default=str)}."
        )

        try:
            resp = httpx.post(
                f"{self.settings.AI_BASE_URL.rstrip('/')}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.settings.AI_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": self.settings.AI_MODEL,
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are a winter travel planning assistant. Respond only with valid JSON.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.4,
                },
                timeout=self.settings.AI_TIMEOUT_SECONDS,
            )
            resp.raise_for_status()
            data = resp.json()
        except httpx.HTTPError as exc:
            logger.error("AI provider request failed: %s", exc)
            raise ServiceUnavailableError("AI itinerary provider is unavailable.") from exc

        try:
            content = data["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            if not isinstance(parsed, dict) or "days" not in parsed:
                raise ValueError("Missing 'days' in AI response.")
            return parsed
        except (KeyError, IndexError, TypeError, ValueError) as exc:
            logger.error("Invalid AI response format: %s", exc)
            raise AppError("AI provider returned an invalid itinerary format.", status_code=502) from exc
