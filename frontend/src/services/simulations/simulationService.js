import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { newSimulationId, utcNowIso } from '../../utils/idGenerator';
import { omitAbsent, toMoneyNumber } from '../../utils/formatters';

export const simulationService = {
  async listSimulations(tripId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/trips/${tripId}/simulations`);
    }
    await simulateDelay(110);
    const db = getMockDb();
    return db.simulations
      .filter((s) => s.trip_id === tripId)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  },

  async listAllUserSimulations(userId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get('/simulations', { params: { user_id: userId } });
    }
    await simulateDelay(110);
    const db = getMockDb();
    const userTripIds = new Set(
      db.trips.filter((t) => !t.deleted_at).map((t) => t.trip_id)
    );
    return db.simulations
      .filter((s) => userTripIds.has(s.trip_id))
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  },

  async createSimulation(payload) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${payload.trip_id}/simulations`, payload);
    }
    await simulateDelay(160);
    const db = getMockDb();
    const now = utcNowIso();
    const simId = newSimulationId();
    const item = omitAbsent({
      PK: `TRIP#${payload.trip_id}`,
      SK: `SIM#${simId}`,
      entity_type: 'SIMULATION',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      simulation_id: simId,
      trip_id: payload.trip_id,
      scenario_name: payload.scenario_name,
      scenario_type: payload.scenario_type,
      original_weather: payload.original_weather,
      simulated_weather: payload.simulated_weather,
      affected_activities: payload.affected_activities || [],
      suggested_alternatives: payload.suggested_alternatives || [],
      revised_itinerary: payload.revised_itinerary || [],
      original_budget: toMoneyNumber(payload.original_budget),
      revised_budget: toMoneyNumber(payload.revised_budget),
      currency: (payload.currency || 'INR').toUpperCase(),
    });
    db.simulations.unshift(item);
    saveMockDb(db);
    return item;
  },
};
