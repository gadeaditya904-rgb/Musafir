"""AI Smart Packing Assistant engine."""

from typing import Optional

from backend.app.ai.ai_service import AIService
from backend.app.ai.prompts import SYSTEM_GROUNDING_RULES
from backend.app.ai.response_schemas import (
    AIPackingGenerateRequest,
    AIPackingGenerateResponse,
)


class PackingEngine:
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    def generate(self, payload: AIPackingGenerateRequest) -> AIPackingGenerateResponse:
        user_prompt = (
            "Generate a practical winter packing checklist organized into these exact 7 categories:\n"
            "1. Winter Clothing\n"
            "2. Footwear\n"
            "3. Travel Accessories\n"
            "4. Electronics\n"
            "5. Health and Personal Care\n"
            "6. Travel Documents\n"
            "7. Adventure Equipment\n\n"
            "Return JSON matching:\n"
            "{\n"
            f'  "destination": "{payload.destination}",\n'
            f'  "duration_days": {payload.duration_days},\n'
            '  "categories": [{"category": "Winter Clothing", "items": ["Thermal wear", "Insulated jacket"]}],\n'
            '  "packing_tips": ["string"]\n'
            "}\n\n"
            f"Destination: {payload.destination}\n"
            f"Dates: {payload.start_date or 'unspecified'} to {payload.end_date or 'unspecified'}\n"
            f"Duration Days: {payload.duration_days}\n"
            f"Travellers: {payload.travellers}\n"
            f"Weather Conditions: {payload.weather_conditions or 'Typical winter conditions'}\n"
            f"Planned Activities: {', '.join(payload.planned_activities) or 'general winter travel'}\n"
        )
        result = self.ai.complete_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=user_prompt,
            response_model=AIPackingGenerateResponse,
            temperature=0.35,
        )
        result.destination = payload.destination
        result.duration_days = payload.duration_days
        return result
