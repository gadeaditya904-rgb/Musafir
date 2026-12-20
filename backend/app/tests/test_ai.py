"""Tests for WinterTrip AI integration module."""

import json
from unittest.mock import MagicMock, patch

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.dependencies import get_repository
from backend.app.main import app


def _mock_user():
    return AuthenticatedUser(user_id="usr_test_1", email="test@wintertrip.ai")


def _mock_repo():
    repo = MagicMock()
    repo.get_trip.return_value = {
        "trip_id": "trip_123",
        "user_id": "usr_test_1",
        "destination_name": "Manali",
        "start_date": "2026-12-26",
        "end_date": "2026-12-28",
        "travellers": 2,
        "total_budget": 20000,
        "currency": "INR",
    }
    repo.get_itinerary_days.return_value = [
        {
            "day_number": 1,
            "travel_date": "2026-12-26",
            "title": "Arrival & Mall Road",
            "activities": [{"title": "Snow Trekking", "estimated_cost": 1500}],
        }
    ]
    repo.list_weather_for_trip.return_value = [
        {"temperature_c": -8, "wind_speed_kmh": 45, "condition": "HEAVY_SNOW"}
    ]
    repo.list_destinations.return_value = [{"name": "Manali", "country": "India"}]
    repo.get_user_profile.return_value = {"name": "Tejas", "preferences": ["snow"]}
    return repo


@pytest.fixture
def client():
    app.dependency_overrides[get_current_user] = _mock_user
    app.dependency_overrides[get_repository] = _mock_repo
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _llm_json_response(payload: dict):
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.raise_for_status = MagicMock()
    mock_resp.json.return_value = {
        "choices": [{"message": {"content": json.dumps(payload)}}]
    }
    return mock_resp


@patch("backend.app.core.config.Settings.ai_configured", new=True)
@patch("backend.app.ai.ai_service.httpx.post")
def test_generate_itinerary(mock_post, client):
    mock_post.return_value = _llm_json_response(
        {
            "trip_overview": "3-day Manali snow trip",
            "destination_info": "Manali, Himachal Pradesh",
            "days": [
                {
                    "day_number": 1,
                    "travel_date": "2026-12-26",
                    "title": "Solang Valley",
                    "description": "Snow activities",
                    "activities": [
                        {
                            "title": "Snow Trekking",
                            "description": "Guided trek",
                            "category": "adventure",
                            "start_time": "09:00",
                            "end_time": "12:00",
                            "location": "Solang",
                            "estimated_cost": 1500,
                            "weather_suitability": "Suitable",
                        }
                    ],
                }
            ],
            "budget_breakdown": {
                "transport_cost": 4000,
                "accommodation_cost": 6000,
                "food_cost": 3000,
                "activities_cost": 1500,
                "other_cost": 500,
                "total_estimated_cost": 15000,
                "budget_note": "Within ₹20,000 budget",
            },
            "travel_recommendations": ["Carry thermal layers"],
            "weather_suitability_summary": "Cold and snowy",
            "safety_recommendations": ["Check road status"],
        }
    )
    resp = client.post(
        "/api/ai/itinerary/generate",
        json={
            "starting_city": "Delhi",
            "destination": "Manali",
            "start_date": "2026-12-26",
            "end_date": "2026-12-28",
            "travellers": 2,
            "total_budget": 20000,
            "interests": ["Snowfall", "Adventure"],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["budget_breakdown"]["total_estimated_cost"] == 15000.0
    assert len(data["days"]) == 1


@patch("backend.app.ai.ai_service.httpx.post")
def test_unauthorized_trip_access(mock_post, client):
    repo = _mock_repo()
    repo.get_trip.return_value = {"trip_id": "trip_other", "user_id": "other_user"}
    app.dependency_overrides[get_repository] = lambda: repo
    resp = client.post(
        "/api/ai/weather/simulate",
        json={"trip_id": "trip_other", "scenario": "heavy_snowfall"},
    )
    assert resp.status_code == 403


def test_invalid_input_validation(client):
    resp = client.post(
        "/api/ai/itinerary/generate",
        json={"starting_city": "", "destination": "Manali", "total_budget": -100},
    )
    assert resp.status_code == 422


@patch("backend.app.ai.ai_service.httpx.post", side_effect=httpx.ConnectError("down"))
def test_external_ai_failure(mock_post, client):
    with patch("backend.app.core.config.Settings.ai_configured", new=True):
        resp = client.post(
            "/api/ai/destinations/recommend",
            json={"budget": 20000, "duration_days": 3},
        )
    assert resp.status_code == 503
