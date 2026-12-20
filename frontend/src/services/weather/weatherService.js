import { apiClient, USE_MOCK_DATA } from '../api/apiClient';
import { getMockDb, saveMockDb, simulateDelay } from '../../data/mock/mockStore';
import { newWeatherId, utcNowIso } from '../../utils/idGenerator';
import { omitAbsent } from '../../utils/formatters';

export const weatherService = {
  async get7DayForecast(destination) {
    return apiClient.get('/weather/forecast', {
      params: { destination },
    });
  },

  async listWeatherForTrip(tripId) {
    if (!USE_MOCK_DATA) {
      return apiClient.get(`/trips/${tripId}/weather`);
    }
    await simulateDelay(110);
    const db = getMockDb();
    return db.weather
      .filter((w) => w.trip_id === tripId)
      .sort((a, b) => (a.forecast_date || '').localeCompare(b.forecast_date || ''));
  },

  async saveWeatherSnapshot(payload) {
    if (!USE_MOCK_DATA) {
      return apiClient.post(`/trips/${payload.trip_id}/weather`, payload);
    }
    await simulateDelay(140);
    const db = getMockDb();
    const now = utcNowIso();
    const item = omitAbsent({
      PK: `TRIP#${payload.trip_id}`,
      SK: `WX#${payload.forecast_date}#${now}`,
      entity_type: 'WEATHER',
      schema_version: 1,
      data_origin: 'SAMPLE',
      created_at: now,
      weather_id: newWeatherId(),
      trip_id: payload.trip_id,
      forecast_date: payload.forecast_date,
      temperature: Number(payload.temperature),
      feels_like: Number(payload.feels_like),
      precipitation_probability: Number(payload.precipitation_probability),
      wind_speed: Number(payload.wind_speed),
      weather_condition: payload.weather_condition,
      source: payload.source || 'MOCK_OPEN_METEO',
      source_ref: payload.source_ref || 'mock://manual-snapshot',
      fetched_at: now,
      is_decision_snapshot: Boolean(payload.is_decision_snapshot),
    });
    db.weather.push(item);
    saveMockDb(db);
    return item;
  },
};
