import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { generateUlid, utcNowIso } from '../../utils/idGenerator';
import { omitAbsent } from '../../utils/formatters';

const SESSION_KEY = 'wintertrip_ai_mock_session_v1';

/**
 * Cognito-ready Authentication Service.
 * In mock mode, validates email against mock profiles without storing passwords.
 * In production mode (VITE_USE_MOCK=false), delegates to Amazon Cognito / FastAPI auth endpoints.
 */
export const authService = {
  async login({ email, password }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post('/auth/login', { email, password });
    }
    await simulateDelay(180);
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new Error('Email and password are required.');
    }

    const db = getMockDb();
    const profile = db.userProfiles.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (!profile) {
      throw new Error(
        'No mock account found for this email. Try aarav.sample@example.com or register a new profile.'
      );
    }

    const session = {
      provider: 'MOCK_COGNITO',
      user_id: profile.user_id,
      email: profile.email,
      issued_at: utcNowIso(),
      token: `mock-jwt-${generateUlid()}`,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { session, profile };
  },

  async register({ full_name, email, password, country = 'IN', preferred_currency = 'INR', phone }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post('/auth/register', {
        full_name,
        email,
        password,
        country,
        preferred_currency,
        phone,
      });
    }
    await simulateDelay(220);
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const db = getMockDb();
    const exists = db.userProfiles.some(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (exists) {
      throw new Error('An account with this email already exists.');
    }

    const now = utcNowIso();
    const userId = `usr_${generateUlid().toLowerCase()}`;
    const pk = `USER#${userId}`;

    const profile = omitAbsent({
      PK: pk,
      SK: 'PROFILE',
      entity_type: 'USER_PROFILE',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: userId,
      item_version: 1,
      user_id: userId,
      full_name: full_name.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || undefined,
      country: country.toUpperCase(),
      preferred_currency: preferred_currency.toUpperCase(),
      account_status: 'ACTIVE',
    });

    const preferences = omitAbsent({
      PK: pk,
      SK: 'PREFERENCES',
      entity_type: 'USER_PREFERENCES',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      updated_at: now,
      updated_by: userId,
      item_version: 1,
      user_id: userId,
      preferred_climate: 'ANY',
      travel_style: 'COMFORT',
      budget_category: 'MID_RANGE',
      notification_preferences: {
        email: true,
        sms: false,
        push: true,
        weather_alerts: true,
        trip_reminders: true,
      },
    });

    db.userProfiles.push(profile);
    db.userPreferences.push(preferences);
    saveMockDb(db);

    const session = {
      provider: 'MOCK_COGNITO',
      user_id: userId,
      email: normalizedEmail,
      issued_at: now,
      token: `mock-jwt-${generateUlid()}`,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { session, profile };
  },

  async requestPasswordReset({ email }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post('/auth/forgot-password', { email });
    }
    await simulateDelay(180);
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error('Please enter a valid email address.');
    }
    return {
      sent: true,
      message: `Mock Cognito reset verification code prepared for ${normalizedEmail}.`,
    };
  },

  async confirmPasswordReset({ email, code, confirmation_code, new_password }) {
    if (!USE_MOCK_DATA) {
      return apiClient.post('/auth/confirm-forgot-password', {
        email,
        confirmation_code: confirmation_code || code,
        new_password,
      });
    }
    await simulateDelay(180);
    if (!code || String(code).trim().length < 4) {
      throw new Error('Please enter the verification code (any 6-digit mock code works).');
    }
    return { reset: true };
  },

  getCurrentSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async getMe() {
    if (!USE_MOCK_DATA) {
      return apiClient.get('/auth/me');
    }
    const session = this.getCurrentSession();
    if (!session) return null;
    const db = getMockDb();
    const profile = db.userProfiles.find((u) => u.user_id === session.user_id) || null;
    const preferences = db.userPreferences.find((u) => u.user_id === session.user_id) || null;
    return { user_id: session.user_id, email: session.email, profile, preferences };
  },

  async logout() {
    if (!USE_MOCK_DATA) {
      await apiClient.post('/auth/logout').catch(() => {});
    }
    sessionStorage.removeItem(SESSION_KEY);
  },
};
