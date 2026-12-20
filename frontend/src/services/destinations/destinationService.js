import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, simulateDelay } from '../../data/mock/mockStore';
import { getDestinationMedia } from '../../data/presentation/destinationMedia';

export const destinationService = {
  async listDestinations(filters = {}) {
    if (!USE_MOCK_DATA) {
      return apiClient.get('/destinations', { params: filters });
    }
    await simulateDelay(120);
    const db = getMockDb();
    let items = [...db.destinations];

    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      // Match destination fields OR any linked attraction name
      const matchingDestIds = new Set(
        db.attractions
          .filter((a) => a.attraction_name.toLowerCase().includes(q))
          .map((a) => a.destination_id)
      );
      items = items.filter(
        (d) =>
          matchingDestIds.has(d.destination_id) ||
          d.destination_name.toLowerCase().includes(q) ||
          d.country.toLowerCase().includes(q) ||
          d.state_region.toLowerCase().includes(q) ||
          (d.experience_tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    if (filters.country_code && filters.country_code !== 'ALL') {
      items = items.filter((d) => d.country_code === filters.country_code);
    }
    if (filters.region_code && filters.region_code !== 'ALL') {
      items = items.filter((d) => d.region_code === filters.region_code);
    }
    if (filters.indiaZone && filters.indiaZone !== 'ALL') {
      items = items.filter((d) => getDestinationMedia(d.destination_id).indiaZone === filters.indiaZone);
    }
    if (filters.travelType && filters.travelType !== 'ALL') {
      items = items.filter((d) =>
        getDestinationMedia(d.destination_id).travelTypes.includes(filters.travelType)
      );
    }
    if (filters.budgetTier && filters.budgetTier !== 'ALL') {
      items = items.filter((d) => {
        const b = Number(d.average_budget || 0);
        if (d.currency !== 'INR') return filters.budgetTier === 'LUXURY';
        if (filters.budgetTier === 'BUDGET') return b <= 4500;
        if (filters.budgetTier === 'MID_RANGE') return b > 4500 && b <= 6000;
        if (filters.budgetTier === 'LUXURY') return b > 6000;
        return true;
      });
    }
    if (filters.month && filters.month !== 'ALL') {
      const m = Number(filters.month);
      items = items.filter((d) => {
        const start = d.best_season?.start_month;
        const end = d.best_season?.end_month;
        if (!start || !end) return true;
        if (start <= end) return m >= start && m <= end;
        return m >= start || m <= end;
      });
    }
    if (filters.tag && filters.tag !== 'ALL') {
      items = items.filter((d) => (d.experience_tags || []).includes(filters.tag));
    }

    if (filters.sortBy === 'popularity') {
      items.sort(
        (a, b) =>
          getDestinationMedia(b.destination_id).popularityScore -
          getDestinationMedia(a.destination_id).popularityScore
      );
    } else if (filters.sortBy === 'budget_asc') {
      items.sort((a, b) => Number(a.average_budget) - Number(b.average_budget));
    } else if (filters.sortBy === 'recommended') {
      items.sort((a, b) => {
        const fa = getDestinationMedia(a.destination_id).isFeatured ? 1 : 0;
        const fb = getDestinationMedia(b.destination_id).isFeatured ? 1 : 0;
        if (fb !== fa) return fb - fa;
        return (
          getDestinationMedia(b.destination_id).popularityScore -
          getDestinationMedia(a.destination_id).popularityScore
        );
      });
    }

    return items;
  },

  async getDestination(destinationId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/destinations/${destinationId}`);
    }
    await simulateDelay(110);
    const db = getMockDb();
    const destination =
      db.destinations.find((d) => d.destination_id === destinationId) || null;
    if (!destination) return null;
    const attractions = db.attractions.filter(
      (a) => a.destination_id === destinationId
    );
    return { destination, attractions };
  },

  async listAttractionsForDestination(destinationId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/destinations/${destinationId}/attractions`);
    }
    await simulateDelay(80);
    const db = getMockDb();
    return db.attractions.filter((a) => a.destination_id === destinationId);
  },

  async listAllAttractions() {
    if (!USE_MOCK_DATA) {
      return apiClient.get('/attractions');
    }
    await simulateDelay(80);
    const db = getMockDb();
    return db.attractions;
  },
};
