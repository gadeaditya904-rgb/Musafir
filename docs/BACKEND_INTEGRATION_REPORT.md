# WinterTrip AI — Backend & Full-Stack Integration Report

## 1. Final Architecture

- **Frontend:** React + Vite + Axios + React Router (`http://localhost:5173/`)
- **Backend:** FastAPI + Pydantic v2 + Uvicorn + Mangum Lambda adapter (`http://127.0.0.1:8000`)
- **AWS Services Used (2 main services):**
  1. **Amazon DynamoDB** (`ap-south-1`): `WT_Users_dev`, `WT_Trips_dev`, `WT_Destinations_dev` via `WinterTripRepository`
  2. **Amazon Cognito** (`ap-south-1`): JWT Bearer verification (RS256/JWKS), sign-up, login, logout, forgot/confirm password
- **External Integrations:**
  - **AI Provider:** OpenAI-compatible Groq endpoint (`AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`)
  - **Weather:** Open-Meteo Geocoding & Forecast APIs

## 2. Backend Folder Structure

- `backend/app/api/routes/` — `auth`, `users`, `trips`, `itinerary`, `activities`, `weather`, `budget`, `packing`, `destinations`, `groups`, `simulations`, `ai`, `packages`
- `backend/app/services/` — business logic layer
- `backend/app/schemas/` — Pydantic request/response models
- `backend/app/database/` — existing DynamoDB repository (preserved untouched)
- `backend/app/integrations/` — `cognito.py`, `open_meteo.py`
- `backend/app/ai/` — itinerary, weather, budget, packing, recommendation, chatbot, package, PDF engines
- `backend/app/core/` — `config.py`, `exceptions.py`, `logging.py`, `security.py`

## 3. Integration Gaps Fixed

1. **Added `GET /api/auth/me`** in `backend/app/api/routes/auth.py` and `AuthService.get_current_user_bundle()` in `backend/app/services/auth_service.py`.
2. **Fixed `frontend/src/services/auth/authService.js`:**
   - `register()` now accepts and sends `password` when `VITE_USE_MOCK=false`.
   - `confirmPasswordReset()` now sends `{ email, confirmation_code, new_password }` matching `ConfirmForgotPasswordRequest`.
   - Added `getMe()` calling `GET /auth/me`.

## 4. Environment Variables (Placeholders Only)

> **Security Note:** The uploaded archive contained a populated `backend/.env`. Do not commit or share it. Rotate any API key that was included in the archive and verify `.env` is ignored by Git.

- Backend: `AWS_REGION`, `WT_USERS_TABLE`, `WT_TRIPS_TABLE`, `WT_DESTINATIONS_TABLE`, `COGNITO_REGION`, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`, `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL`, `CORS_ORIGINS`
- Frontend: `VITE_API_BASE_URL=http://localhost:8000/api`, `VITE_USE_MOCK=true` (set to `false` when testing live backend/Cognito)

## 5. Local Setup & Running

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
- Swagger UI: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
- App URL: `http://localhost:5173/`

## 6. Test Results

Ran `pytest` across all 4 test suites:
- `backend/app/database/tests/test_database.py` (4 tests) — **PASSED**
- `backend/app/tests/test_api.py` (10 tests) — **PASSED**
- `backend/app/tests/test_ai.py` (4 tests) — **PASSED**
- `backend/app/tests/test_packages.py` (4 tests) — **PASSED**

**Total: 22 passed, 0 failed (5.34s).**

## 7. Remaining Manual AWS Configuration

- **Amazon Cognito:** Create a User Pool & App Client in `ap-south-1` and set `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID` in `backend/.env`. Until configured, protected Cognito endpoints return `503 Service Unavailable`.
- **Amazon DynamoDB:** Ensure `WT_Users_dev`, `WT_Trips_dev`, and `WT_Destinations_dev` exist in `ap-south-1` and the runtime IAM role/credentials grant access per `backend/app/database/infra/iam_policy_dev.json`.
- **AI Key Rotation:** Rotate any API key originally bundled in `backend/.env`.
