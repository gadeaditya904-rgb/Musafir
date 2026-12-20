"""AI intelligence API routes for WinterTrip AI."""

import logging
import threading
import time
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.app.ai.budget_engine import BudgetEngine
from backend.app.ai.chatbot_engine import ChatbotEngine
from backend.app.ai.itinerary_engine import ItineraryEngine
from backend.app.ai.packing_engine import PackingEngine
from backend.app.ai.recommendation_engine import RecommendationEngine
from backend.app.ai.response_schemas import (
    AIBudgetAnalyzeRequest,
    AIBudgetAnalyzeResponse,
    AIChatRequest,
    AIChatResponse,
    AIDestinationRecommendRequest,
    AIDestinationRecommendResponse,
    AIItineraryRequest,
    AIItineraryResponse,
    AIPackingGenerateRequest,
    AIPackingGenerateResponse,
    AIReplanRequest,
    AIReplanResponse,
    AISimulateRequest,
    AISimulateResponse,
    AIWeatherAnalyzeRequest,
    AIWeatherAnalyzeResponse,
)
from backend.app.ai.weather_engine import WeatherEngine
from backend.app.core.config import get_settings
from backend.app.core.exceptions import AppError, NotFoundError
from backend.app.core.security import AuthenticatedUser, ensure_user_matches, get_current_user
from backend.app.database.repository import WinterTripRepository
from backend.app.dependencies import get_repository
from backend.app.integrations.open_meteo import OpenMeteoClient

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["AI Intelligence"])
_optional_bearer = HTTPBearer(auto_error=False)

# Sliding-window per-user rate limiter (30 AI requests per 60s)
_RATE_LOCK = threading.Lock()
_RATE_WINDOW: Dict[str, List[float]] = {}
_RATE_LIMIT_MAX = 30
_RATE_LIMIT_SECONDS = 60.0


def _enforce_rate_limit(user_id: str) -> None:
    now = time.monotonic()
    with _RATE_LOCK:
        stamps = [t for t in _RATE_WINDOW.get(user_id, []) if now - t < _RATE_LIMIT_SECONDS]
        if len(stamps) >= _RATE_LIMIT_MAX:
            raise AppError(
                "Too many AI requests. Please wait a minute before trying again.",
                status_code=429,
                code="RATE_LIMITED",
            )
        stamps.append(now)
        _RATE_WINDOW[user_id] = stamps


def _get_ai_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_optional_bearer),
) -> AuthenticatedUser:
    settings = get_settings()
    if not settings.cognito_configured:
        return AuthenticatedUser(user_id="dev_user", email="dev@wintertrip.ai")
    return get_current_user(credentials=credentials)


def _verify_trip_access_or_fallback(
    repo: WinterTripRepository,
    trip_id: str,
    caller: AuthenticatedUser,
    allow_fallback: bool = False,
) -> Optional[Dict[str, Any]]:
    try:
        trip = repo.get_trip(trip_id)
    except Exception as exc:
        if allow_fallback and not get_settings().cognito_configured:
            logger.info("DynamoDB trip lookup unavailable in dev mode: %s", type(exc).__name__)
            return None
        raise
    if not trip:
        if allow_fallback and not get_settings().cognito_configured:
            return None
        raise NotFoundError(f"Trip '{trip_id}' not found.")
    ensure_user_matches(caller, trip.get("user_id", ""))
    return trip


def _fetch_open_meteo_safe(
    destination: str, travel_date: Optional[str]
) -> Optional[Dict[str, Any]]:
    if not travel_date:
        return None
    try:
        client = OpenMeteoClient()
        coords = client.geocode(destination)
        return client.fetch_daily_forecast(
            latitude=coords["latitude"],
            longitude=coords["longitude"],
            forecast_date=travel_date[:10],
        )
    except Exception as exc:
        logger.info("Open-Meteo lookup unavailable for %s: %s", destination, type(exc).__name__)
        return None


@router.post("/itinerary/generate", response_model=AIItineraryResponse)
def generate_itinerary(
    payload: AIItineraryRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
):
    _enforce_rate_limit(caller.user_id)
    weather = _fetch_open_meteo_safe(payload.destination, payload.start_date)
    engine = ItineraryEngine()
    return engine.generate(payload, weather_data=[weather] if weather else None)


@router.post("/weather/analyze", response_model=AIWeatherAnalyzeResponse)
def analyze_weather(
    payload: AIWeatherAnalyzeRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    _enforce_rate_limit(caller.user_id)
    actual_weather: Optional[Dict[str, Any]] = None
    if payload.trip_id:
        trip = _verify_trip_access_or_fallback(
            repo, payload.trip_id, caller, allow_fallback=bool(payload.destination)
        )
        if trip is not None:
            try:
                snapshots = repo.list_weather_for_trip(payload.trip_id)
                if snapshots:
                    actual_weather = snapshots[0]
            except Exception:
                pass

    if actual_weather is None:
        actual_weather = _fetch_open_meteo_safe(payload.destination, payload.travel_date)

    engine = WeatherEngine()
    return engine.analyze(payload, actual_weather)


@router.post("/itinerary/replan", response_model=AIReplanResponse)
def replan_itinerary(
    payload: AIReplanRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    _enforce_rate_limit(caller.user_id)
    has_inline = bool(payload.destination and payload.original_days is not None)
    trip = _verify_trip_access_or_fallback(
        repo, payload.trip_id, caller, allow_fallback=has_inline
    )
    if trip is not None:
        days = repo.get_itinerary_days(payload.trip_id)
        weather_snapshots = repo.list_weather_for_trip(payload.trip_id)
        destination = trip.get("destination_name", payload.destination or "Unknown")
        if not weather_snapshots and destination != "Unknown":
            wx = _fetch_open_meteo_safe(destination, trip.get("start_date"))
            if wx:
                weather_snapshots = [wx]
    else:
        days = payload.original_days or []
        weather_snapshots = payload.weather_data or []
        destination = payload.destination or "Unknown"

    engine = ItineraryEngine()
    return engine.replan(
        trip_id=payload.trip_id,
        destination=destination,
        original_days=days,
        weather_data=weather_snapshots,
        reason=payload.reason,
    )


@router.post("/weather/simulate", response_model=AISimulateResponse)
def simulate_weather(
    payload: AISimulateRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    _enforce_rate_limit(caller.user_id)
    has_inline = bool(payload.destination and payload.original_days is not None)
    trip = _verify_trip_access_or_fallback(
        repo, payload.trip_id, caller, allow_fallback=has_inline
    )
    if trip is not None:
        days = repo.get_itinerary_days(payload.trip_id)
        destination = trip.get("destination_name", payload.destination or "Unknown")
    else:
        days = payload.original_days or []
        destination = payload.destination or "Unknown"

    engine = WeatherEngine()
    return engine.simulate(
        payload=payload,
        destination=destination,
        original_days=days,
    )


@router.post("/budget/analyze", response_model=AIBudgetAnalyzeResponse)
def analyze_budget(
    payload: AIBudgetAnalyzeRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    _enforce_rate_limit(caller.user_id)
    if payload.trip_id:
        _verify_trip_access_or_fallback(
            repo, payload.trip_id, caller, allow_fallback=bool(payload.destination)
        )
    engine = BudgetEngine()
    return engine.analyze(payload)


@router.post("/packing/generate", response_model=AIPackingGenerateResponse)
def generate_packing(
    payload: AIPackingGenerateRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    _enforce_rate_limit(caller.user_id)
    if payload.trip_id:
        _verify_trip_access_or_fallback(
            repo, payload.trip_id, caller, allow_fallback=bool(payload.destination)
        )
    engine = PackingEngine()
    return engine.generate(payload)


@router.post("/destinations/recommend", response_model=AIDestinationRecommendResponse)
def recommend_destinations(
    payload: AIDestinationRecommendRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    _enforce_rate_limit(caller.user_id)
    existing: List[Dict[str, Any]] = []
    try:
        existing = repo.list_destinations(limit=15)
    except Exception:
        existing = []
    engine = RecommendationEngine()
    return engine.recommend(payload, existing_destinations=existing)


@router.post("/chat", response_model=AIChatResponse)
def chat_with_assistant(
    payload: AIChatRequest,
    caller: AuthenticatedUser = Depends(_get_ai_user),
    repo: WinterTripRepository = Depends(get_repository),
):
    _enforce_rate_limit(caller.user_id)
    trip_context: Optional[Dict[str, Any]] = payload.trip_context
    if payload.trip_id:
        trip = _verify_trip_access_or_fallback(
            repo, payload.trip_id, caller, allow_fallback=True
        )
        if trip is not None:
            days = repo.get_itinerary_days(payload.trip_id)
            weather = repo.list_weather_for_trip(payload.trip_id)
            trip_context = {
                "trip_id": payload.trip_id,
                "destination": trip.get("destination_name"),
                "start_date": trip.get("start_date"),
                "end_date": trip.get("end_date"),
                "travellers": trip.get("travellers"),
                "total_budget": trip.get("total_budget"),
                "currency": trip.get("currency", "INR"),
                "itinerary_days": days[:5],
                "weather_snapshots": weather[:3],
            }

    user_profile: Optional[Dict[str, Any]] = None
    try:
        user_profile = repo.get_user_profile(caller.user_id)
    except Exception:
        user_profile = None

    engine = ChatbotEngine()
    return engine.chat(
        user_id=caller.user_id,
        payload=payload,
        trip_context=trip_context,
        user_profile=user_profile,
    )


@router.delete("/chat/{conversation_id}")
def clear_chat_history(
    conversation_id: str,
    caller: AuthenticatedUser = Depends(_get_ai_user),
):
    ChatbotEngine().clear_history(caller.user_id, conversation_id)
    return {"cleared": True, "conversation_id": conversation_id}
