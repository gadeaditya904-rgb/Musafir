# Backend Integration Requirements

This document lists the frontend API expectations and integration notes for the WinterTrip AI backend developer. **No backend files were modified.**

## 1. Base URL & Environment
- **Frontend Env Var:** `VITE_API_BASE_URL` (defaults to `http://localhost:8000/api`)
- **Mock Toggle:** `VITE_USE_MOCK` (defaults to `true`; set to `false` in `.env` when connecting to live FastAPI/AWS Lambda endpoints)
- **Timeout:** `12000ms` configured in `src/services/api/apiClient.js`

## 2. Authentication & Headers
- **Header:** `Authorization: Bearer <token>` injected automatically by `apiClient` request interceptor.
- **Error Format Expected:** JSON with `detail` (FastAPI standard) or `message` field, e.g.:
  ```json
  { "detail": "Invalid credentials or expired token." }
  ```

## 3. Endpoint Contracts Expected by Frontend Services
- `authService.js`: `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/me`
- `destinationService.js`: `/destinations`, `/destinations/{destinationId}`
- `tripService.js`: `/trips`, `/trips/{tripId}`
- `itineraryService.js`: `/trips/{tripId}/itinerary`
- `weatherService.js`: `/weather/{destinationId}`, `/trips/{tripId}/weather`
- `budgetService.js`: `/trips/{tripId}/budget`
- `packingService.js`: `/trips/{tripId}/packing`
- `simulationService.js`: `/simulations`
- `groupService.js`: `/groups`, `/groups/{groupId}`
- `aiService.js`: `/ai/chat`, `/ai/packages`

## 4. CORS Requirement
- Ensure FastAPI `CORSMiddleware` allows `http://localhost:5173` (and production domain) with `Authorization` and `Content-Type` headers.
