import {
  MOCK_USER_PROFILES,
  MOCK_USER_PREFERENCES,
  MOCK_GROUPS,
  MOCK_GROUP_MEMBERSHIPS,
} from '../mock/usersData';
import { MOCK_DESTINATIONS, MOCK_ATTRACTIONS } from '../mock/destinationsData';
import {
  MOCK_TRIPS,
  MOCK_ITINERARIES,
  MOCK_ITINERARY_HISTORY,
  MOCK_ACTIVITIES,
  MOCK_WEATHER,
  MOCK_BUDGETS,
  MOCK_PACKING_ITEMS,
  MOCK_SIMULATIONS,
  MOCK_GROUP_TRIPS,
} from '../mock/tripsData';

const STORAGE_KEY = 'wintertrip_ai_mock_db_v1';

function buildInitialDb() {
  return {
    userProfiles: structuredClone(MOCK_USER_PROFILES),
    userPreferences: structuredClone(MOCK_USER_PREFERENCES),
    groups: structuredClone(MOCK_GROUPS),
    groupMemberships: structuredClone(MOCK_GROUP_MEMBERSHIPS),
    destinations: structuredClone(MOCK_DESTINATIONS),
    attractions: structuredClone(MOCK_ATTRACTIONS),
    trips: structuredClone(MOCK_TRIPS),
    itineraries: structuredClone(MOCK_ITINERARIES),
    itineraryHistory: structuredClone(MOCK_ITINERARY_HISTORY),
    activities: structuredClone(MOCK_ACTIVITIES),
    weather: structuredClone(MOCK_WEATHER),
    budgets: structuredClone(MOCK_BUDGETS),
    packingItems: structuredClone(MOCK_PACKING_ITEMS),
    simulations: structuredClone(MOCK_SIMULATIONS),
    groupTrips: structuredClone(MOCK_GROUP_TRIPS),
  };
}

export function getMockDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.trips) && Array.isArray(parsed.destinations)) {
        // Automatically refresh destination/attraction catalog when expanded
        if (parsed.destinations.length < MOCK_DESTINATIONS.length) {
          parsed.destinations = structuredClone(MOCK_DESTINATIONS);
          parsed.attractions = structuredClone(MOCK_ATTRACTIONS);
          saveMockDb(parsed);
        }
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  const initial = buildInitialDb();
  saveMockDb(initial);
  return initial;
}

export function saveMockDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in mock mode
  }
  return db;
}

export function resetMockDb() {
  const fresh = buildInitialDb();
  saveMockDb(fresh);
  return fresh;
}

export function simulateDelay(ms = 140) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
