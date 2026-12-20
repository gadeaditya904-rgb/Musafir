import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { utcNowIso } from '../../utils/idGenerator';
import { omitAbsent } from '../../utils/formatters';

export const userService = {
  async getProfileAndPreferences(userId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/users/${userId}`);
    }
    await simulateDelay(100);
    const db = getMockDb();
    const profile = db.userProfiles.find((u) => u.user_id === userId) || null;
    const preferences = db.userPreferences.find((p) => p.user_id === userId) || null;
    return { profile, preferences };
  },

  async updateProfile(userId, updates) {
    if (!USE_MOCK_DATA) {
      return apiClient.patch(`/users/${userId}/profile`, updates);
    }
    await simulateDelay(140);
    const db = getMockDb();
    const idx = db.userProfiles.findIndex((u) => u.user_id === userId);
    if (idx === -1) throw new Error('User profile not found.');

    const current = db.userProfiles[idx];
    const next = omitAbsent({
      ...current,
      full_name: updates.full_name?.trim() ?? current.full_name,
      phone: updates.phone !== undefined ? updates.phone.trim() : current.phone,
      country: updates.country ? updates.country.toUpperCase() : current.country,
      preferred_currency: updates.preferred_currency
        ? updates.preferred_currency.toUpperCase()
        : current.preferred_currency,
      updated_at: utcNowIso(),
      updated_by: userId,
      item_version: (current.item_version || 1) + 1,
    });
    db.userProfiles[idx] = next;
    saveMockDb(db);
    return next;
  },

  async updatePreferences(userId, updates) {
    if (!USE_MOCK_DATA) {
      return apiClient.patch(`/users/${userId}/preferences`, updates);
    }
    await simulateDelay(140);
    const db = getMockDb();
    const idx = db.userPreferences.findIndex((p) => p.user_id === userId);
    if (idx === -1) throw new Error('User preferences not found.');

    const current = db.userPreferences[idx];
    const next = omitAbsent({
      ...current,
      preferred_climate: updates.preferred_climate ?? current.preferred_climate,
      travel_style: updates.travel_style ?? current.travel_style,
      budget_category: updates.budget_category ?? current.budget_category,
      notification_preferences: updates.notification_preferences
        ? { ...current.notification_preferences, ...updates.notification_preferences }
        : current.notification_preferences,
      updated_at: utcNowIso(),
      updated_by: userId,
      item_version: (current.item_version || 1) + 1,
    });
    db.userPreferences[idx] = next;
    saveMockDb(db);
    return next;
  },

  async listMockDirectoryUsers() {
    if (!USE_MOCK_DATA) {
      return apiClient.get('/users');
    }
    await simulateDelay(80);
    const db = getMockDb();
    return db.userProfiles;
  },
};
