# WinterTrip AI – Backend

Modular FastAPI backend for **WinterTrip AI**, integrated with the existing React frontend (`/api` prefix) and the existing Amazon DynamoDB single-table/multi-table repository (`backend/app/database/`).

## Architecture & Folder Structure

```text
backend/
  app/
    main.py                  # FastAPI app + Mangum Lambda handler
    dependencies.py          # Shared FastAPI dependencies (repository)
    core/
      config.py              # Pydantic Settings (.env)
      security.py            # Cognito JWT Bearer verification & user checks
      exceptions.py          # Standardized error handlers
      logging.py             # Structured JSON logging
    api/routes/              # HTTP route handlers under /api
      auth.py, users.py, trips.py, itinerary.py, activities.py,
      weather.py, budget.py, packing.py, destinations.py, groups.py, simulations.py
    schemas/                 # Pydantic request/validation models
    services/                # Business logic layer
    integrations/            # Cognito & Open-Meteo clients
    database/                # Existing DynamoDB repository (preserved untouched)
    tests/                   # Backend API unit/integration tests
  requirements.txt
  .env.example
```

## Technology Stack

- **Framework:** FastAPI + Uvicorn
- **AWS Lambda Adapter:** Mangum (`backend.app.main.handler`)
- **Database:** Amazon DynamoDB (`WT_Users_dev`, `WT_Trips_dev`, `WT_Destinations_dev` in `ap-south-1`) via `WinterTripRepository`
- **Auth:** Amazon Cognito (JWT RS256 verification via JWKS + `cognito-idp`)
- **Weather:** Open-Meteo Geocoding & Forecast APIs
- **Testing:** Pytest + FastAPI `TestClient`

## Local Setup & Run

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

- **Swagger UI:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/health`

## Testing

Run from the repository root (`wintertrip-ai/`):

```powershell
.\backend\.venv\Scripts\python.exe -m pytest backend/app/database/tests/test_database.py backend/app/tests/test_api.py -v
```

## AWS Lambda Deployment

1. Package `backend/` dependencies and `backend/app/` into a Lambda deployment zip or container image.
2. Set the Lambda handler to `backend.app.main.handler`.
3. Attach an IAM role with permissions for `WT_Users_dev`, `WT_Trips_dev`, and `WT_Destinations_dev` (see `backend/app/database/infra/iam_policy_dev.json`).
4. Configure environment variables (`AWS_REGION`, `WT_USERS_TABLE`, `WT_TRIPS_TABLE`, `WT_DESTINATIONS_TABLE`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`, `AI_API_KEY`, `CORS_ORIGINS`).

## Known Limitations & Required AWS Configuration

- **Cognito:** `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID` must be set for authentication endpoints and JWT verification to work; otherwise, auth endpoints return `503 Service Unavailable`.
- **AI Itinerary:** `AI_API_KEY` must be set to use the AI itinerary generator; otherwise, it returns `503 Service Unavailable`.
- **Frontend:** `frontend/src/services/auth/authService.js` does not currently send `password` in `register()` when `VITE_USE_MOCK=false`; Cognito registration requires `password`.
