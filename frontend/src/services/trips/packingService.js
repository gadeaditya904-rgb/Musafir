import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { newPackingItemId, utcNowIso } from '../../utils/idGenerator';
import { omitAbsent } from '../../utils/formatters';

export const packingService = {
  async listPackingItems(tripId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/trips/${tripId}/packing`);
    }
    await simulateDelay(100);
    const db = getMockDb();
    return db.packingItems.filter((item) => item.trip_id === tripId);
  },

  async addPackingItem({
    trip_id,
    item_name,
    category,
    reason,
    quantity = 1,
    actor_user_id = 'USER',
  }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${trip_id}/packing`, {
        item_name,
        category,
        reason,
        quantity,
      });
    }
    await simulateDelay(120);
    const db = getMockDb();
    const itemId = newPackingItemId(item_name);
    const duplicate = db.packingItems.some(
      (i) => i.trip_id === trip_id && i.item_id === itemId
    );
    if (duplicate) {
      throw new Error(`"${item_name}" is already on this trip's packing list.`);
    }

    const now = utcNowIso();
    const item = omitAbsent({
      PK: `TRIP#${trip_id}`,
      SK: `PACK#${itemId}`,
      entity_type: 'PACKING_ITEM',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: actor_user_id,
      item_version: 1,
      item_id: itemId,
      trip_id,
      item_name: item_name.trim(),
      category,
      reason: reason?.trim(),
      quantity: Number(quantity),
      is_completed: false,
    });
    db.packingItems.push(item);
    saveMockDb(db);
    return item;
  },

  async updatePackingItem(tripId, itemId, updates, actorUserId = 'USER') {
    if (!USE_MOCK_DATA) {
      return apiClient.patch(`/trips/${tripId}/packing/${itemId}`, updates);
    }
    await simulateDelay(100);
    const db = getMockDb();
    const idx = db.packingItems.findIndex(
      (i) => i.trip_id === tripId && i.item_id === itemId
    );
    if (idx === -1) throw new Error('Packing item not found.');

    const current = db.packingItems[idx];
    const next = omitAbsent({
      ...current,
      item_name: updates.item_name?.trim() ?? current.item_name,
      category: updates.category ?? current.category,
      reason: updates.reason !== undefined ? updates.reason.trim() : current.reason,
      quantity:
        updates.quantity !== undefined ? Number(updates.quantity) : current.quantity,
      is_completed:
        updates.is_completed !== undefined
          ? Boolean(updates.is_completed)
          : current.is_completed,
      updated_at: utcNowIso(),
      updated_by: actorUserId,
      item_version: (current.item_version || 1) + 1,
    });
    db.packingItems[idx] = next;
    saveMockDb(db);
    return next;
  },

  async deletePackingItem(tripId, itemId) {
    if (!USE_MOCK_DATA) {
      return apiClient.delete(`/trips/${tripId}/packing/${itemId}`);
    }
    await simulateDelay(100);
    const db = getMockDb();
    db.packingItems = db.packingItems.filter(
      (i) => !(i.trip_id === tripId && i.item_id === itemId)
    );
    saveMockDb(db);
    return { deleted: true };
  },
};
