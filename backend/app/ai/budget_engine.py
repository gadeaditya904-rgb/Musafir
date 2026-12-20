"""AI Smart Budget Assistant engine with backend-verified numerical totals."""

import json
from typing import Optional

from backend.app.ai.ai_service import AIService
from backend.app.ai.prompts import SYSTEM_GROUNDING_RULES
from backend.app.ai.response_schemas import (
    AIBudgetAnalyzeRequest,
    AIBudgetAnalyzeResponse,
)


class BudgetEngine:
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    def analyze(self, payload: AIBudgetAnalyzeRequest) -> AIBudgetAnalyzeResponse:
        user_prompt = (
            "Analyze the winter trip budget and provide an estimated breakdown across: "
            "Transportation, Accommodation, Food, Activities, Shopping, Emergency, Other Expenses.\n"
            "Return JSON matching:\n"
            "{\n"
            f'  "currency": "{payload.currency}",\n'
            f'  "user_budget": {payload.user_budget},\n'
            '  "total_estimated_expenditure": 0.0,\n'
            '  "remaining_budget": 0.0,\n'
            '  "is_over_budget": false,\n'
            '  "breakdown": [{"category": "Transportation", "estimated_cost": 0.0, "notes": "string"}],\n'
            '  "budget_saving_suggestions": ["string"],\n'
            '  "expensive_activities": ["string"],\n'
            '  "affordable_alternatives": ["string"]\n'
            "}\n\n"
            f"Destination: {payload.destination}\n"
            f"Travellers: {payload.travellers}\n"
            f"Duration Days: {payload.duration_days}\n"
            f"User Budget: {payload.user_budget} {payload.currency}\n"
            f"Planned Activities: {', '.join(payload.planned_activities) or 'standard sightseeing'}\n"
            f"Existing Recorded Expenses: {json.dumps(payload.existing_expenses or {}, default=str)}\n"
        )
        result = self.ai.complete_json(
            system_prompt=SYSTEM_GROUNDING_RULES,
            user_prompt=user_prompt,
            response_model=AIBudgetAnalyzeResponse,
            temperature=0.3,
        )

        # Always compute numerical totals in backend, never rely on LLM arithmetic alone
        total = round(sum(item.estimated_cost for item in result.breakdown), 2)
        remaining = round(payload.user_budget - total, 2)
        result.currency = payload.currency
        result.user_budget = payload.user_budget
        result.total_estimated_expenditure = total
        result.per_person_cost = round(total / max(1, payload.travellers), 2)
        result.remaining_budget = remaining
        result.is_over_budget = total > payload.user_budget
        return result
