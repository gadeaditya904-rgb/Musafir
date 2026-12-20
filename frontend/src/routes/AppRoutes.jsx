import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';
import { AppLayout } from '../layouts/AppLayout';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';

const LandingPage = lazy(() => import('../pages/landing/LandingPage').then((m) => ({ default: m.LandingPage || m.default })));
const LoginPage = lazy(() => import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage || m.default })));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage || m.default })));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage || m.default })));
const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage || m.default })));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage || m.default })));
const PreferencesPage = lazy(() => import('../pages/profile/PreferencesPage').then((m) => ({ default: m.PreferencesPage || m.default })));
const DestinationsPage = lazy(() => import('../pages/destinations/DestinationsPage').then((m) => ({ default: m.DestinationsPage || m.default })));
const DestinationDetailsPage = lazy(() => import('../pages/destinations/DestinationDetailsPage').then((m) => ({ default: m.DestinationDetailsPage || m.default })));
const MyTripsPage = lazy(() => import('../pages/trips/MyTripsPage').then((m) => ({ default: m.MyTripsPage || m.default })));
const CreateTripPage = lazy(() => import('../pages/trips/CreateTripPage').then((m) => ({ default: m.CreateTripPage || m.default })));
const TripDetailsPage = lazy(() => import('../pages/trips/TripDetailsPage').then((m) => ({ default: m.TripDetailsPage || m.default })));
const ItineraryPage = lazy(() => import('../pages/itinerary/ItineraryPage').then((m) => ({ default: m.ItineraryPage || m.default })));
const ActivitiesPage = lazy(() => import('../pages/itinerary/ActivitiesPage').then((m) => ({ default: m.ActivitiesPage || m.default })));
const WeatherPage = lazy(() => import('../pages/weather/WeatherPage').then((m) => ({ default: m.WeatherPage || m.default })));
const BudgetPage = lazy(() => import('../pages/budget/BudgetPage').then((m) => ({ default: m.BudgetPage || m.default })));
const PackingPage = lazy(() => import('../pages/packing/PackingPage').then((m) => ({ default: m.PackingPage || m.default })));
const GroupsPage = lazy(() => import('../pages/groups/GroupsPage').then((m) => ({ default: m.GroupsPage || m.default })));
const GroupDetailsPage = lazy(() => import('../pages/groups/GroupDetailsPage').then((m) => ({ default: m.GroupDetailsPage || m.default })));
const SimulationsPage = lazy(() => import('../pages/simulations/SimulationsPage').then((m) => ({ default: m.SimulationsPage || m.default })));
const PackageGeneratorPage = lazy(() => import('../pages/packages/PackageGeneratorPage').then((m) => ({ default: m.PackageGeneratorPage || m.default })));
const TripIntelligencePage = lazy(() => import('../pages/intelligence/TripIntelligencePage').then((m) => ({ default: m.TripIntelligencePage || m.default })));
const BookingsPage = lazy(() => import('../pages/bookings/BookingsPage').then((m) => ({ default: m.BookingsPage || m.default })));

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '50vh',
        display: 'grid',
        placeItems: 'center',
        padding: 32,
        color: 'var(--color-text-muted)',
        fontSize: '0.92rem',
      }}
    >
      Loading MUSAFIR...
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/preferences" element={<PreferencesPage />} />
            <Route path="/destinations" element={<DestinationsPage />} />
            <Route path="/destinations/:destinationId" element={<DestinationDetailsPage />} />
            <Route path="/trips" element={<MyTripsPage />} />
            <Route path="/trips/create" element={<CreateTripPage />} />
            <Route path="/trips/:tripId" element={<TripDetailsPage />} />
            <Route path="/trips/:tripId/itinerary" element={<ItineraryPage />} />
            <Route path="/trips/:tripId/activities" element={<ActivitiesPage />} />
            <Route path="/trips/:tripId/weather" element={<WeatherPage />} />
            <Route path="/trips/:tripId/budget" element={<BudgetPage />} />
            <Route path="/trips/:tripId/packing" element={<PackingPage />} />
            <Route path="/groups" element={<GroupsPage />} />
            <Route path="/groups/:groupId" element={<GroupDetailsPage />} />
            <Route path="/simulations" element={<SimulationsPage />} />
            <Route path="/intelligence" element={<TripIntelligencePage />} />
            <Route path="/packages/generator" element={<PackageGeneratorPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route
              path="*"
              element={
                <EmptyState
                  title="Page Not Found"
                  description="The requested MUSAFIR route does not exist."
                  action={
                    <Link to="/dashboard">
                      <Button>Return to Dashboard</Button>
                    </Link>
                  }
                />
              }
            />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
