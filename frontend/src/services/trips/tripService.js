import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { newTripId, utcNowIso } from '../../utils/idGenerator';
import { omitAbsent, toMoneyNumber } from '../../utils/formatters';

export const tripService = {
  async listUserTrips(userId, { trip_status } = {}) {
    if (!USE_MOCK_DATA) {
      return apiClient.get('/trips', { params: { user_id: userId, trip_status } });
    }
    await simulateDelay(120);
    const db = getMockDb();

    // Include trips owned by user OR linked via active group membership
    const userGroupIds = new Set(
      db.groupMemberships
        .filter((m) => m.user_id === userId && m.membership_status === 'ACTIVE')
        .map((m) => m.group_id)
    );
    const groupTripIds = new Set(
      db.groupTrips
        .filter((gt) => gt.group_status === 'ACTIVE' && userGroupIds.has(gt.group_id))
        .map((gt) => gt.trip_id)
    );

    let items = db.trips.filter(
      (t) => !t.deleted_at && (t.user_id === userId || groupTripIds.has(t.trip_id))
    );
    if (trip_status && trip_status !== 'ALL') {
      items = items.filter((t) => t.trip_status === trip_status);
    }
    return items.sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
  },

  async getTrip(tripId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/trips/${tripId}`);
    }
    await simulateDelay(90);
    const db = getMockDb();
    const trip = db.trips.find((t) => t.trip_id === tripId && !t.deleted_at);
    return trip || null;
  },

  async createTrip({
    user_id,
    trip_name,
    starting_city,
    destination_id,
    start_date,
    end_date,
    travellers,
    total_budget,
    currency = 'INR',
    interests = [],
    trip_status = 'PLANNED',
  }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post('/trips', {
        trip_name,
        starting_city,
        destination_id,
        start_date,
        end_date,
        travellers,
        total_budget,
        currency,
        interests,
        trip_status,
      });
    }
    await simulateDelay(160);
    const db = getMockDb();
    const now = utcNowIso();
    const tid = newTripId();

    const tripItem = omitAbsent({
      PK: `TRIP#${tid}`,
      SK: 'METADATA',
      entity_type: 'TRIP',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: user_id,
      item_version: 1,
      trip_id: tid,
      user_id,
      trip_name: trip_name?.trim(),
      starting_city: starting_city.trim(),
      destination_id,
      start_date,
      end_date,
      travellers: Number(travellers),
      total_budget: toMoneyNumber(total_budget),
      currency: currency.toUpperCase(),
      interests: Array.isArray(interests) ? interests : [],
      trip_status,
      GSI1PK: `USER#${user_id}`,
      GSI1SK: `TRIP#${start_date}#${tid}`,
    });

    db.trips.unshift(tripItem);
    saveMockDb(db);
    return tripItem;
  },

  async updateTrip(tripId, { actor_user_id, expected_item_version, updates }) {
    if (!USE_MOCK_DATA) {
      return apiClient.patch(`/trips/${tripId}`, {
        expected_item_version,
        updates,
      });
    }
    await simulateDelay(140);
    const db = getMockDb();
    const idx = db.trips.findIndex((t) => t.trip_id === tripId && !t.deleted_at);
    if (idx === -1) throw new Error('Trip not found.');

    const current = db.trips[idx];
    if (
      expected_item_version !== undefined &&
      current.item_version !== expected_item_version
    ) {
      throw new Error('Trip update conflict: version mismatch.');
    }

    const allowedFields = [
      'trip_name',
      'starting_city',
      'destination_id',
      'start_date',
      'end_date',
      'travellers',
      'total_budget',
      'currency',
      'interests',
      'trip_status',
    ];

    const sanitized = {};
    allowedFields.forEach((field) => {
      if (updates[field] !== undefined && updates[field] !== null) {
        if (field === 'total_budget') {
          sanitized[field] = toMoneyNumber(updates[field]);
        } else if (field === 'travellers') {
          sanitized[field] = Number(updates[field]);
        } else if (field === 'currency') {
          sanitized[field] = String(updates[field]).toUpperCase();
        } else {
          sanitized[field] = updates[field];
        }
      }
    });

    const next = omitAbsent({
      ...current,
      ...sanitized,
      updated_at: utcNowIso(),
      updated_by: actor_user_id,
      item_version: (current.item_version || 1) + 1,
    });

    if (sanitized.start_date) {
      next.GSI1SK = `TRIP#${sanitized.start_date}#${tripId}`;
    }

    db.trips[idx] = next;
    saveMockDb(db);
    return next;
  },

  async deleteTrip(tripId, { actor_user_id }) {
    if (!USE_MOCK_DATA) {
      return apiClient.delete(`/trips/${tripId}`);
    }
    await simulateDelay(140);
    const db = getMockDb();
    const idx = db.trips.findIndex((t) => t.trip_id === tripId && !t.deleted_at);
    if (idx === -1) throw new Error('Trip not found.');

    const now = utcNowIso();
    const current = db.trips[idx];
    db.trips[idx] = {
      ...current,
      deleted_at: now,
      trip_status: 'ARCHIVED',
      updated_at: now,
      updated_by: actor_user_id,
      item_version: (current.item_version || 1) + 1,
    };
    saveMockDb(db);
    return db.trips[idx];
  },
};
