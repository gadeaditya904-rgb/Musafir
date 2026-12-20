"""AI Destination Recommendation engine."""

import json
from typing import Any, Dict, List, Optional

from backend.app.ai.ai_service import AIService
from backend.app.ai.prompts import SYSTEM_GROUNDING_RULES
from backend.app.ai.response_schemas import (
    AIDestinationRecommendRequest,
    AIDestinationRecommendResponse,
)


class RecommendationEngine:
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    def recommend(
        self,
        payload: AIDestinationRecommendRequest,
        existing_destinations: Optional[List[Dict[str, Any]]] = None,
    ) -> AIDestinationRecommendResponse:
        user_prompt = (
            "Recommend 3-5 suitable winter destinations based on the user's preferences. "
            "Prefer destinations from the provided catalog when they match, and do NOT invent "
            "destinations or claim current live snow conditions.\n"
            "Return JSON matching:\n"
            "{\n"
            '  "recommendations": [{\n'
            '    "name": "string",\n'
            '    "country_and_region": "string",\n'
            '    "why_it_matches": "string",\n'
            '    "recommended_activities": ["string"],\n'
            '    "estimated_budget_range": "string",\n'
            '    "suitable_duration": "string",\n'
            '    "winter_considerations": ["string"]\n'
            "  }]\n"
            "}\n\n"
            f"Preferred Climate: {payload.preferred_climate}\n"
            f"Budget: {payload.budget} {payload.currency}\n"
            f"Interests: {', '.join(payload.interests) or 'winter travel'}\n"
            f"Duration Days: {payload.duration_days}\n"
            f"Travel Style: {payload.travel_style}\n"
            f"Starting Location: {payload.starting_location}\n"
            f"Existing Destination Catalog: {json.dumps((existing_destinations or [])[:15], default=str)}\n"
        )
        return self.ai.complete_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=user_prompt,
            response_model=AIDestinationRecommendResponse,
            temperature=0.45,
        )
