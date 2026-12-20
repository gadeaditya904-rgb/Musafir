"""Comprehensive backend API tests with mocked repository and Cognito."""

from decimal import Decimal
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from backend.app.core.security import AuthenticatedUser, get_current_user
from backend.app.dependencies import get_repository
from backend.app.main import app


@pytest.fixture
def mock_repo():
    repo = MagicMock()
    repo._serialize_item.side_effect = lambda x: x
    return repo


@pytest.fixture
def client(mock_repo):
    app.dependency_overrides[get_repository] = lambda: mock_repo
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        user_id="usr_test_1", email="test@example.com", token="tok"
    )
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "cognito_configured" in data
    assert "ai_configured" in data


def test_openapi_routes_registered(client):
    resp = client.get("/openapi.json")
    assert resp.status_code == 200
    paths = resp.json()["paths"]
    for expected in [
        "/api/auth/login",
        "/api/auth/register",
        "/api/users/{user_id}",
        "/api/trips",
        "/api/trips/{trip_id}/itinerary",
        "/api/trips/{trip_id}/weather",
        "/api/trips/{trip_id}/budget",
        "/api/trips/{trip_id}/packing",
        "/api/destinations",
        "/api/groups",
        "/api/simulations",
    ]:
        assert expected in paths


def test_unauthenticated_request_rejected():
    app.dependency_overrides.clear()
    with TestClient(app) as c:
        resp = c.get("/api/trips")
        assert resp.status_code == 401


def test_user_cannot_access_other_user_profile(client):
    resp = client.get("/api/users/usr_other")
    assert resp.status_code == 403


def test_trip_create_and_date_validation(client, mock_repo):
    bad_resp = client.post(
        "/api/trips",
        json={
            "starting_city": "Delhi",
            "destination_id": "dest_manali",
            "start_date": "2026-12-25",
            "end_date": "2026-12-20",
            "travellers": 2,
            "total_budget": 20000,
        },
    )
    assert bad_resp.status_code == 422

    mock_repo.create_trip.return_value = {
        "trip_id": "trip_123",
        "user_id": "usr_test_1",
        "starting_city": "Delhi",
    }
    good_resp = client.post(
        "/api/trips",
        json={
            "starting_city": "Delhi",
            "destination_id": "dest_manali",
            "start_date": "2026-12-20",
            "end_date": "2026-12-25",
            "travellers": 2,
            "total_budget": 20000,
            "currency": "INR",
        },
    )
    assert good_resp.status_code == 200
    assert good_resp.json()["trip_id"] == "trip_123"


def test_itinerary_revision_requires_approval(client, mock_repo):
    mock_repo.authorize_trip_access.return_value = {"trip_id": "trip_123"}
    resp = client.post(
        "/api/trips/trip_123/itinerary/revise",
        json={
            "day_number": 1,
            "change_reason": "HEAVY_SNOW",
            "new_activities": [],
            "replaced_activity_ids": [],
            "approved": False,
        },
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "PROPOSED_PENDING_APPROVAL"
    mock_repo.revise_itinerary_day.assert_not_called()


def test_budget_calculation_uses_decimal(client, mock_repo):
    mock_repo.authorize_trip_access.return_value = {
        "trip_id": "trip_123",
        "travellers": 2,
    }
    mock_repo.save_budget_version.return_value = {
        "budget_id": "bud_1",
        "total_cost": Decimal("10000"),
    }
    resp = client.post(
        "/api/trips/trip_123/budget",
        json={
            "transport_cost": 4000,
            "accommodation_cost": 3000,
            "food_cost": 1500,
            "activities_cost": 1000,
            "other_cost": 500,
            "currency": "INR",
        },
    )
    assert resp.status_code == 200
    assert float(resp.json()["per_person_cost"]) == 5000.0


def test_packing_duplicate_prevention(client, mock_repo):
    mock_repo.authorize_trip_access.return_value = {"trip_id": "trip_123"}
    mock_repo.list_packing_items.return_value = [{"item_id": "itm_thermal-wear"}]
    resp = client.post(
        "/api/trips/trip_123/packing",
        json={"item_name": "Thermal Wear", "category": "CLOTHING", "quantity": 2},
    )
    assert resp.status_code == 409


def test_group_owner_permission_enforced(client, mock_repo):
    mock_repo.list_group_members.return_value = [
        {"user_id": "usr_test_1", "membership_role": "MEMBER"}
    ]
    resp = client.post(
        "/api/groups/grp_1/members",
        json={"user_id": "usr_2", "membership_role": "MEMBER"},
    )
    assert resp.status_code == 403


def test_simulation_creation(client, mock_repo):
    mock_repo.authorize_trip_access.return_value = {"trip_id": "trip_123"}
    mock_repo.save_simulation.return_value = {"simulation_id": "sim_1"}
    resp = client.post(
        "/api/trips/trip_123/simulations",
        json={
            "scenario_name": "Heavy Snowfall",
            "scenario_type": "SNOWSTORM",
            "original_weather": {"condition": "CLEAR"},
            "simulated_weather": {"condition": "HEAVY_SNOW"},
            "original_budget": 10000,
            "revised_budget": 12000,
            "currency": "INR",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["simulation_id"] == "sim_1"
