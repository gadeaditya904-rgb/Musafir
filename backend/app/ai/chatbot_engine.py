"""Context-aware AI Travel Assistant Chatbot engine."""

import json
import threading
from typing import Any, Dict, List, Optional, Tuple

from backend.app.ai.ai_service import AIService
from backend.app.ai.prompts import CHATBOT_SYSTEM_PROMPT
from backend.app.ai.response_schemas import (
    AIChatAction,
    AIChatRequest,
    AIChatResponse,
)
from backend.app.database.keys import generate_ulid

# Thread-safe conversation memory keyed by (user_id, conversation_id)
_CONVERSATION_LOCK = threading.Lock()
_CONVERSATIONS: Dict[Tuple[str, str], List[Dict[str, str]]] = {}
_MAX_HISTORY_MESSAGES = 20


class ChatbotEngine:
    def __init__(self, ai_service: Optional[AIService] = None):
        self.ai = ai_service or AIService()

    def get_history(self, user_id: str, conversation_id: str) -> List[Dict[str, str]]:
        with _CONVERSATION_LOCK:
            return list(_CONVERSATIONS.get((user_id, conversation_id), []))

    def clear_history(self, user_id: str, conversation_id: str) -> None:
        with _CONVERSATION_LOCK:
            _CONVERSATIONS.pop((user_id, conversation_id), None)

    def _append_history(
        self, user_id: str, conversation_id: str, user_msg: str, assistant_msg: str
    ) -> None:
        with _CONVERSATION_LOCK:
            key = (user_id, conversation_id)
            history = _CONVERSATIONS.setdefault(key, [])
            history.append({"role": "user", "content": user_msg})
            history.append({"role": "assistant", "content": assistant_msg})
            if len(history) > _MAX_HISTORY_MESSAGES:
                _CONVERSATIONS[key] = history[-_MAX_HISTORY_MESSAGES:]

    def chat(
        self,
        *,
        user_id: str,
        payload: AIChatRequest,
        trip_context: Optional[Dict[str, Any]] = None,
        user_profile: Optional[Dict[str, Any]] = None,
    ) -> AIChatResponse:
        conv_id = payload.conversation_id or f"conv_{generate_ulid()}"
        history = self.get_history(user_id, conv_id)

        context_block = {
            "user_profile": user_profile or {},
            "selected_trip": trip_context or {},
        }
        user_prompt = (
            f"Application Context:\n{json.dumps(context_block, default=str)}\n\n"
            f"User Message:\n{payload.message}"
        )

        raw = self.ai.complete_raw_json(
            system_prompt=CHATBOT_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            messages_history=history,
            temperature=0.5,
        )

        reply = str(raw.get("reply") or "I'm here to help plan your winter trip! Could you share a few more details?")
        intent = str(raw.get("intent") or "general_travel")

        actions: List[AIChatAction] = []
        for item in raw.get("suggested_actions") or []:
            if isinstance(item, dict) and item.get("label") and item.get("action_type"):
                try:
                    actions.append(AIChatAction.model_validate(item))
                except Exception:
                    continue

        self._append_history(user_id, conv_id, payload.message, reply)

        return AIChatResponse(
            conversation_id=conv_id,
            reply=reply,
            intent=intent,
            suggested_actions=actions,
            related_trip_id=payload.trip_id,
        )
