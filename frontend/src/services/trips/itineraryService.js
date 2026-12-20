import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import {
  newActivityId,
  newItineraryId,
  utcNowIso,
  zeroPadDay,
  zeroPadVersion,
} from '../../utils/idGenerator';
import { omitAbsent, toMoneyNumber } from '../../utils/formatters';

function recalculateDayCost(db, tripId, dayNumber) {
  const dayActs = db.activities.filter(
    (a) =>
      a.trip_id === tripId &&
      a.day_number === dayNumber &&
      a.status !== 'REPLACED' &&
      a.status !== 'CANCELLED'
  );
  const sum = dayActs.reduce((acc, a) => acc + Number(a.estimated_cost || 0), 0);
  const dayIdx = db.itineraries.findIndex(
    (d) => d.trip_id === tripId && d.day_number === dayNumber
  );
  if (dayIdx !== -1) {
    db.itineraries[dayIdx] = {
      ...db.itineraries[dayIdx],
      total_day_cost: toMoneyNumber(sum),
      updated_at: utcNowIso(),
    };
  }
}

export const itineraryService = {
  async getItinerary(tripId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/trips/${tripId}/itinerary`);
    }
    await simulateDelay(110);
    const db = getMockDb();
    const itinerary_days = db.itineraries
      .filter((d) => d.trip_id === tripId)
      .sort((a, b) => a.day_number - b.day_number);
    const activities = db.activities
      .filter((a) => a.trip_id === tripId)
      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
    const history = db.itineraryHistory
      .filter((h) => h.trip_id === tripId)
      .sort((a, b) => b.version - a.version);
    return { itinerary_days, activities, history };
  },

  async createItineraryDay({
    trip_id,
    day_number,
    travel_date,
    title,
    description,
    currency = 'INR',
    actor_user_id,
  }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${trip_id}/itinerary`, {
        day_number,
        travel_date,
        title,
        description,
        currency,
      });
    }
    await simulateDelay(140);
    const db = getMockDb();
    const exists = db.itineraries.some(
      (d) => d.trip_id === trip_id && d.day_number === Number(day_number)
    );
    if (exists) {
      throw new Error(`Day ${day_number} already exists in this itinerary.`);
    }

    const now = utcNowIso();
    const dayItem = omitAbsent({
      PK: `TRIP#${trip_id}`,
      SK: `ITIN#${zeroPadDay(Number(day_number))}`,
      entity_type: 'ITINERARY',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: actor_user_id || 'USER',
      itinerary_id: newItineraryId(),
      trip_id,
      day_number: Number(day_number),
      travel_date,
      title: title.trim(),
      description: description?.trim(),
      total_day_cost: 0,
      currency: currency.toUpperCase(),
      version: 1,
      generated_at: now,
      generated_by: 'USER',
      change_reason: 'INITIAL',
    });

    db.itineraries.push(dayItem);
    saveMockDb(db);
    return dayItem;
  },

  async addActivity({
    trip_id,
    day_number,
    activity_name,
    description,
    start_time,
    end_time,
    estimated_cost,
    currency = 'INR',
    location_name,
    weather_suitable = true,
    suitability_reason,
    status = 'PLANNED',
    attraction_id,
    actor_user_id,
  }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${trip_id}/activities`, {
        day_number,
        activity_name,
        description,
        start_time,
        end_time,
        estimated_cost,
        currency,
        location_name,
        weather_suitable,
        suitability_reason,
        status,
        attraction_id,
      });
    }
    await simulateDelay(130);
    const db = getMockDb();
    const now = utcNowIso();
    const actId = newActivityId();
    const dayNum = Number(day_number);

    const actItem = omitAbsent({
      PK: `TRIP#${trip_id}`,
      SK: `ACT#${zeroPadDay(dayNum)}#${actId}`,
      entity_type: 'ACTIVITY',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: actor_user_id || 'USER',
      item_version: 1,
      activity_id: actId,
      trip_id,
      day_number: dayNum,
      activity_name: activity_name.trim(),
      description: description?.trim(),
      start_time,
      end_time,
      estimated_cost: toMoneyNumber(estimated_cost),
      currency: currency.toUpperCase(),
      location_name: location_name.trim(),
      weather_suitable: Boolean(weather_suitable),
      suitability_reason: suitability_reason?.trim(),
      status,
      attraction_id,
    });

    db.activities.push(actItem);
    recalculateDayCost(db, trip_id, dayNum);
    saveMockDb(db);
    return actItem;
  },

  async updateActivity(tripId, activityId, updates, actorUserId) {
    if (!USE_MOCK_DATA) {
      return apiClient.patch(`/trips/${tripId}/activities/${activityId}`, updates);
    }
    await simulateDelay(120);
    const db = getMockDb();
    const idx = db.activities.findIndex(
      (a) => a.trip_id === tripId && a.activity_id === activityId
    );
    if (idx === -1) throw new Error('Activity not found.');

    const current = db.activities[idx];
    const next = omitAbsent({
      ...current,
      activity_name: updates.activity_name?.trim() ?? current.activity_name,
      description:
        updates.description !== undefined
          ? updates.description.trim()
          : current.description,
      start_time: updates.start_time ?? current.start_time,
      end_time: updates.end_time ?? current.end_time,
      estimated_cost:
        updates.estimated_cost !== undefined
          ? toMoneyNumber(updates.estimated_cost)
          : current.estimated_cost,
      location_name: updates.location_name?.trim() ?? current.location_name,
      weather_suitable:
        updates.weather_suitable !== undefined
          ? Boolean(updates.weather_suitable)
          : current.weather_suitable,
      suitability_reason:
        updates.suitability_reason !== undefined
          ? updates.suitability_reason.trim()
          : current.suitability_reason,
      status: updates.status ?? current.status,
      updated_at: utcNowIso(),
      updated_by: actorUserId || 'USER',
      item_version: (current.item_version || 1) + 1,
    });

    db.activities[idx] = next;
    recalculateDayCost(db, tripId, current.day_number);
    saveMockDb(db);
    return next;
  },

  async deleteActivity(tripId, activityId) {
    if (!USE_MOCK_DATA) {
      return apiClient.delete(`/trips/${tripId}/activities/${activityId}`);
    }
    await simulateDelay(120);
    const db = getMockDb();
    const target = db.activities.find(
      (a) => a.trip_id === tripId && a.activity_id === activityId
    );
    if (!target) throw new Error('Activity not found.');
    db.activities = db.activities.filter(
      (a) => !(a.trip_id === tripId && a.activity_id === activityId)
    );
    recalculateDayCost(db, tripId, target.day_number);
    saveMockDb(db);
    return { deleted: true };
  },

  async swapActivityOrder(tripId, firstActivityId, secondActivityId, actorUserId) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${tripId}/activities/reorder`, {
        first_activity_id: firstActivityId,
        second_activity_id: secondActivityId,
      });
    }
    await simulateDelay(100);
    const db = getMockDb();
    const idxA = db.activities.findIndex(
      (a) => a.trip_id === tripId && a.activity_id === firstActivityId
    );
    const idxB = db.activities.findIndex(
      (a) => a.trip_id === tripId && a.activity_id === secondActivityId
    );
    if (idxA === -1 || idxB === -1) throw new Error('Activities to swap not found.');

    const actA = db.activities[idxA];
    const actB = db.activities[idxB];
    const now = utcNowIso();

    // Swap time slots cleanly so chronological sorting reflects the user's rearranged order
    db.activities[idxA] = {
      ...actA,
      start_time: actB.start_time,
      end_time: actB.end_time,
      updated_at: now,
      updated_by: actorUserId || 'USER',
    };
    db.activities[idxB] = {
      ...actB,
      start_time: actA.start_time,
      end_time: actA.end_time,
      updated_at: now,
      updated_by: actorUserId || 'USER',
    };
    saveMockDb(db);
    return { swapped: true };
  },

  async reviseItineraryDay({
    trip_id,
    day_number,
    new_title,
    change_reason = 'WEATHER_UPDATE',
    generated_by = 'AI_ENGINE',
    actor_user_id,
    replaced_activity_id,
    replacement_activity,
    source_simulation_id,
  }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${trip_id}/itinerary/revise`, {
        day_number,
        new_title,
        change_reason,
        generated_by,
        replaced_activity_id,
        replacement_activity,
        source_simulation_id,
      });
    }
    await simulateDelay(180);
    const db = getMockDb();
    const dayIdx = db.itineraries.findIndex(
      (d) => d.trip_id === trip_id && d.day_number === Number(day_number)
    );
    if (dayIdx === -1) throw new Error(`Itinerary Day ${day_number} not found.`);

    const now = utcNowIso();
    const oldDay = db.itineraries[dayIdx];
    const historyItem = omitAbsent({
      ...oldDay,
      SK: `ITINHIST#${zeroPadDay(Number(day_number))}#${zeroPadVersion(oldDay.version)}`,
      entity_type: 'ITINERARY_HISTORY',
      superseded_at: now,
    });
    delete historyItem.updated_at;
    delete historyItem.updated_by;
    db.itineraryHistory.push(historyItem);

    const newActId = newActivityId();
    if (replaced_activity_id) {
      const oldActIdx = db.activities.findIndex(
        (a) => a.trip_id === trip_id && a.activity_id === replaced_activity_id
      );
      if (oldActIdx !== -1) {
        db.activities[oldActIdx] = {
          ...db.activities[oldActIdx],
          status: 'REPLACED',
          replaced_by: newActId,
          updated_at: now,
          updated_by: actor_user_id || 'USER',
        };
      }
    }

    const createdAct = omitAbsent({
      PK: `TRIP#${trip_id}`,
      SK: `ACT#${zeroPadDay(Number(day_number))}#${newActId}`,
      entity_type: 'ACTIVITY',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: actor_user_id || 'USER',
      item_version: 1,
      activity_id: newActId,
      trip_id,
      day_number: Number(day_number),
      activity_name: replacement_activity.activity_name,
      description: replacement_activity.description,
      start_time: replacement_activity.start_time,
      end_time: replacement_activity.end_time,
      estimated_cost: toMoneyNumber(replacement_activity.estimated_cost || 0),
      currency: oldDay.currency || 'INR',
      location_name: replacement_activity.location_name,
      weather_suitable: true,
      suitability_reason: replacement_activity.suitability_reason,
      status: 'PLANNED',
    });
    db.activities.push(createdAct);

    const activeDayCost = db.activities
      .filter(
        (a) =>
          a.trip_id === trip_id &&
          a.day_number === Number(day_number) &&
          a.status !== 'REPLACED' &&
          a.status !== 'CANCELLED'
      )
      .reduce((sum, a) => sum + Number(a.estimated_cost || 0), 0);

    db.itineraries[dayIdx] = omitAbsent({
      ...oldDay,
      title: new_title || oldDay.title,
      version: (oldDay.version || 1) + 1,
      total_day_cost: toMoneyNumber(activeDayCost),
      generated_at: now,
      generated_by,
      change_reason,
      source_simulation_id,
      updated_at: now,
      updated_by: actor_user_id || 'USER',
    });

    saveMockDb(db);
    return {
      updated_day: db.itineraries[dayIdx],
      created_activity: createdAct,
      history_item: historyItem,
    };
  },
};
