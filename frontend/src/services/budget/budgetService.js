import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { newBudgetId, utcNowIso, zeroPadVersion } from '../../utils/idGenerator';
import { omitAbsent, toMoneyNumber } from '../../utils/formatters';

export const budgetService = {
  async listBudgetHistory(tripId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/trips/${tripId}/budget`);
    }
    await simulateDelay(110);
    const db = getMockDb();
    return db.budgets
      .filter((b) => b.trip_id === tripId)
      .sort((a, b) => b.version - a.version);
  },

  async saveBudgetVersion({
    trip_id,
    transport_cost,
    accommodation_cost,
    food_cost,
    activities_cost,
    other_cost,
    currency = 'INR',
    price_basis = 'ESTIMATE',
    change_reason = 'USER_UPDATE',
  }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${trip_id}/budget`, {
        transport_cost,
        accommodation_cost,
        food_cost,
        activities_cost,
        other_cost,
        currency,
        price_basis,
        change_reason,
      });
    }
    await simulateDelay(140);
    const db = getMockDb();
    const existing = db.budgets.filter((b) => b.trip_id === trip_id);
    const nextVersion =
      existing.length > 0 ? Math.max(...existing.map((b) => b.version)) + 1 : 1;

    const t = toMoneyNumber(transport_cost);
    const a = toMoneyNumber(accommodation_cost);
    const f = toMoneyNumber(food_cost);
    const act = toMoneyNumber(activities_cost);
    const o = toMoneyNumber(other_cost);
    const total = toMoneyNumber(t + a + f + act + o);
    const now = utcNowIso();

    const item = omitAbsent({
      PK: `TRIP#${trip_id}`,
      SK: `BUDGET#${zeroPadVersion(nextVersion)}`,
      entity_type: 'BUDGET',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      budget_id: newBudgetId(),
      trip_id,
      version: nextVersion,
      transport_cost: t,
      accommodation_cost: a,
      food_cost: f,
      activities_cost: act,
      other_cost: o,
      total_cost: total,
      currency: currency.toUpperCase(),
      price_basis,
      change_reason,
      calculated_at: now,
    });

    db.budgets.push(item);
    saveMockDb(db);
    return item;
  },
};
