"""Reusable external LLM service for MUSAFIR."""

import json
import logging
import time
from typing import Any, Dict, List, Optional, Type, TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from backend.app.core.config import Settings, get_settings
from backend.app.core.exceptions import AppError, ServiceUnavailableError

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)


class AIService:
    """Centralized LLM client with timeouts, rate-limit handling, and Pydantic validation."""

    def __init__(self, settings: Optional[Settings] = None):
        self.settings = settings or get_settings()

    def _require_configured(self) -> None:
        if not self.settings.ai_configured:
            raise ServiceUnavailableError(
                "AI service is not configured. Set AI_API_KEY in backend environment variables."
            )

    def complete_json(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        response_model: Type[T],
        messages_history: Optional[List[Dict[str, str]]] = None,
        temperature: float = 0.4,
        timeout_seconds: Optional[int] = None,
    ) -> T:
        """Call the configured LLM endpoint and validate the JSON response against response_model."""
        raw = self.complete_raw_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            messages_history=messages_history,
            temperature=temperature,
            timeout_seconds=timeout_seconds,
        )
        try:
            return response_model.model_validate(raw)
        except ValidationError as exc:
            logger.error("AI response failed schema validation: %s", exc.error_count())
            raise AppError(
                "AI provider returned a response that did not match the expected structure.",
                status_code=502,
            ) from exc

    def complete_raw_json(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        messages_history: Optional[List[Dict[str, str]]] = None,
        temperature: float = 0.4,
        timeout_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Call the configured LLM endpoint and return parsed JSON dict."""
        self._require_configured()

        messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
        if messages_history:
            messages.extend(messages_history[-10:])
        messages.append({"role": "user", "content": user_prompt})

        is_gemini = (
            self.settings.AI_PROVIDER.lower() == "gemini"
            or "generativelanguage.googleapis.com" in self.settings.AI_BASE_URL
        )

        if is_gemini:
            model_name = self.settings.AI_MODEL.replace("models/", "")
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{model_name}:generateContent"
            )
            headers = {
                "Content-Type": "application/json",
                "x-goog-api-key": self.settings.AI_API_KEY,
            }
            contents = []
            for m in messages[1:]:
                role = "model" if m["role"] == "assistant" else "user"
                contents.append({"role": role, "parts": [{"text": m["content"]}]})
            payload: Dict[str, Any] = {
                "system_instruction": {"parts": [{"text": system_prompt}]},
                "contents": contents,
                "generationConfig": {
                    "temperature": temperature,
                    "responseMimeType": "application/json",
                },
            }
        else:
            url = f"{self.settings.AI_BASE_URL.rstrip('/')}/chat/completions"
            headers = {
                "Authorization": f"Bearer {self.settings.AI_API_KEY}",
                "Content-Type": "application/json",
            }
            payload = {
                "model": self.settings.AI_MODEL,
                "messages": messages,
                "response_format": {"type": "json_object"},
                "temperature": temperature,
            }

        last_exc: Optional[Exception] = None
        for attempt in range(3):
            try:
                resp = httpx.post(
                    url,
                    headers=headers,
                    json=payload,
                    timeout=timeout_seconds or self.settings.AI_TIMEOUT_SECONDS,
                )
                if resp.status_code == 400 and "response_format" in payload:
                    logger.warning("AI provider returned 400 with response_format; retrying without response_format")
                    payload.pop("response_format", None)
                    continue
                if resp.status_code == 429:
                    logger.warning("AI provider rate limit hit (attempt %d)", attempt + 1)
                    if attempt < 2:
                        retry_after = resp.headers.get("Retry-After")
                        wait_s = min(10.0, float(retry_after)) if retry_after and retry_after.replace(".", "", 1).isdigit() else (2.5 * (attempt + 1))
                        time.sleep(wait_s)
                        continue
                    raise ServiceUnavailableError(
                        "AI service is currently rate-limited. Please try again shortly."
                    )
                resp.raise_for_status()
                data = resp.json()
                break
            except httpx.TimeoutException as exc:
                logger.error("AI provider request timed out")
                raise ServiceUnavailableError(
                    "AI service timed out. Please try again."
                ) from exc
            except httpx.HTTPError as exc:
                last_exc = exc
                logger.error("AI provider HTTP error: %s", type(exc).__name__)
                raise ServiceUnavailableError(
                    "AI service is temporarily unavailable."
                ) from exc
        else:
            raise ServiceUnavailableError("AI service is temporarily unavailable.") from last_exc

        try:
            if is_gemini:
                content = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            else:
                content = data["choices"][0]["message"]["content"].strip()
            if content.startswith("```"):
                content = content.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
            parsed = json.loads(content)
            if not isinstance(parsed, dict):
                raise ValueError("Expected JSON object from AI provider.")
            return parsed
        except (KeyError, IndexError, TypeError, ValueError) as exc:
            logger.error("Invalid JSON from AI provider: %s", type(exc).__name__)
            raise AppError("AI provider returned an invalid JSON response.", status_code=502) from exc
