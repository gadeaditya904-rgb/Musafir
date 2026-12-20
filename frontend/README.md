# WinterTrip AI — Frontend Application

Intelligent winter travel planning frontend built with **ReactJS**, **Vite**, **React Router DOM**, **Axios**, **Recharts**, and **Lucide React** for the AWS Winter Hackathon.

---

## 1. Project Overview

WinterTrip AI helps travellers plan winter journeys engineered around shifting alpine weather. This frontend is strictly aligned with the existing DynamoDB single-table schemas in `../backend/app/database/`:

- **`WT_Users_dev`**: `USER_PROFILE`, `USER_PREFERENCES`, `EMAIL_LOCK`, `GROUP`, `GROUP_MEMBERSHIP`
- **`WT_Trips_dev`**: `TRIP`, `ITINERARY`, `ITINERARY_HISTORY`, `ACTIVITY`, `WEATHER`, `BUDGET`, `PACKING_ITEM`, `SIMULATION`, `GROUP_TRIP`
- **`WT_Destinations_dev`**: `DESTINATION`, `ATTRACTION`

No backend Python files or DynamoDB table definitions were modified.

---

## 2. Technology Stack

- **React 18** (Functional Components & Hooks)
- **JavaScript (ES2022+)**
- **Vite 6**
- **React Router DOM v6**
- **Axios** (pre-configured for FastAPI / AWS API Gateway)
- **Recharts** (budget breakdown & version comparison charts)
- **Lucide React** (iconography)
- **CSS3** (design tokens, responsive grids, compositor-safe animations, native `<dialog>` transitions, `prefers-reduced-motion` support)

---

## 3. Installation & Running Commands

```bash
cd wintertrip-ai/frontend
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

---

## 4. Environment Configuration

Copy `.env.example` to `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_USE_MOCK=true
VITE_COGNITO_REGION=ap-south-1
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
```

---

## 5. Folder Structure

```text
frontend/
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── components/
    │   ├── common/          # Button, Input, Select, Card, Badge, Modal, ConfirmDialog, Skeleton, EmptyState, ErrorState, SafeImage, SnowCanvas, ToastContainer
    │   └── navigation/      # Sidebar, Topbar, TripSubNav
    ├── context/             # AuthContext, ToastContext
    ├── data/
    │   ├── mock/            # DynamoDB-aligned JSON datasets + localStorage-backed mockStore
    │   └── presentation/    # Presentation-only destination imagery & editorial taglines
    ├── layouts/             # AppLayout, AuthLayout
    ├── pages/
    │   ├── auth/            # LoginPage, RegisterPage, ForgotPasswordPage
    │   ├── budget/          # BudgetPage (Recharts + version comparison)
    │   ├── dashboard/       # DashboardPage
    │   ├── destinations/    # DestinationsPage, DestinationDetailsPage
    │   ├── groups/          # GroupsPage, GroupDetailsPage
    │   ├── itinerary/       # ItineraryPage, ActivitiesPage
    │   ├── packing/         # PackingPage
    │   ├── profile/         # ProfilePage, PreferencesPage
    │   ├── simulations/     # SimulationsPage
    │   ├── trips/           # MyTripsPage, CreateTripPage, TripDetailsPage
    │   └── weather/         # WeatherPage (Forecasts + Weather-Based Itinerary Updates)
    ├── routes/              # AppRoutes, ProtectedRoute
    ├── services/            # Modular API services (apiClient, auth, users, destinations, trips, weather, budget, groups, simulations)
    ├── styles/              # tokens.css, animations.css, global.css
    └── utils/               # idGenerator.js (ULID + entity prefixes), formatters.js, validators.js
```

---

## 6. Mock Data Architecture

While `VITE_USE_MOCK=true`, all services read and persist mutations in `localStorage` (`wintertrip_ai_mock_db_v1`) seeded from `src/data/mock/`:

- **Users**: Includes `Aarav Sharma` (`aarav.sample@example.com`, matching `backend/app/database/seed.py`) plus additional sample users.
- **Destinations**: Includes `Manali` (`dst_in_manali`) & `Solang Valley` (`atr_in_solang-valley`) from `seed.py` alongside 7 other curated winter destinations.
- **Trips & Related Entities**: Includes trips across `ACTIVE`, `PLANNED`, and `COMPLETED` statuses with itineraries, version history, activities, weather snapshots, versioned budgets, packing items, group trips, and simulation records.

Use the **Reset Seed** button in the top navigation bar at any time to restore the initial mock seed data.

---

## 7. Future FastAPI & Amazon Cognito Integration

1. **FastAPI Integration**:
   - Implement REST endpoints under `VITE_API_BASE_URL` (e.g., `/trips`, `/trips/{tripId}/itinerary`, `/trips/{tripId}/weather`, `/trips/{tripId}/budget`, `/trips/{tripId}/packing`, `/destinations`, `/groups`, `/simulations`, `/users/{userId}`) backed by `WinterTripRepository`.
   - Set `VITE_USE_MOCK=false` in `.env`. All service files in `src/services/` automatically route through `apiClient` (Axios) without modifying React UI components.
2. **Amazon Cognito Integration**:
   - Replace mock session handlers in `src/services/auth/authService.js` with Cognito Hosted UI / AWS Amplify Auth (`signIn`, `signUp`, `forgotPassword`, `confirmForgotPassword`, `fetchAuthSession`).
   - `apiClient` already attaches `Authorization: Bearer <token>` via `setAuthTokenProvider` in `AuthContext`.
