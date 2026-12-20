import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CloudSnow,
  Thermometer,
  Wind,
  Droplets,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { aiService } from '../../services/ai/aiService';
import { tripService } from '../../services/trips/tripService';
import { weatherService } from '../../services/weather/weatherService';
import { itineraryService } from '../../services/trips/itineraryService';
import { simulationService } from '../../services/simulations/simulationService';
import { DestinationBackdrop } from '../../components/destinations/DestinationBackdrop';
import { SkeletonHandoff, ProgressActionButton } from '../../components/animations';
import { TripSubNav } from '../../components/navigation/TripSubNav';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input, Select } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatDate, formatDateTime, formatMoney } from '../../utils/formatters';

export function WeatherPage() {
  const { tripId } = useParams();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [weatherList, setWeatherList] = useState([]);
  const [itineraryDays, setItineraryDays] = useState([]);
  const [activities, setActivities] = useState([]);
  const [simulations, setSimulations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [wxForm, setWxForm] = useState({
    forecast_date: '',
    temperature: -3.5,
    feels_like: -8.0,
    precipitation_probability: 45,
    wind_speed: 22,
    weather_condition: 'Light Snowfall',
    source: 'MOCK_OPEN_METEO',
    is_decision_snapshot: false,
  });
  const [savingWx, setSavingWx] = useState(false);
  const [applyingId, setApplyingId] = useState('');
  const [aiWxLoading, setAiWxLoading] = useState(false);
  const [aiWxResult, setAiWxResult] = useState(null);
  const [aiReplanResult, setAiReplanResult] = useState(null);

  const handleAiWeatherAnalyze = async () => {
    setAiWxLoading(true);
    try {
      const res = await aiService.analyzeWeather({
        trip_id: tripId,
        destination: trip?.destination_name || 'Manali',
        travel_date: trip?.start_date,
        activities: activities.slice(0, 8).map((a) => ({
          title: a.activity_name,
          category: a.category || 'outdoor',
          day_number: a.day_number,
        })),
      });
      setAiWxResult(res);
      showToast('AI weather analysis complete.', 'success');
    } catch (err) {
      showToast(err.message || 'AI weather analysis failed.', 'error');
    } finally {
      setAiWxLoading(false);
    }
  };

  const handleAiReplan = async () => {
    setAiWxLoading(true);
    try {
      const res = await aiService.replanItinerary({
        trip_id: tripId,
        destination: trip?.destination_name || 'Manali',
        original_days: itineraryDays,
        weather_data: weatherList,
        reason: 'Weather-based optimization',
      });
      setAiReplanResult(res);
      showToast('AI replanning proposal ready for review.', 'success');
    } catch (err) {
      showToast(err.message || 'AI replanning failed.', 'error');
    } finally {
      setAiWxLoading(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [t, wx, itin, sims] = await Promise.all([
        tripService.getTrip(tripId),
        weatherService.listWeatherForTrip(tripId),
        itineraryService.getItinerary(tripId),
        simulationService.listSimulations(tripId),
      ]);
      if (!t) throw new Error('Trip not found.');
      setTrip(t);
      setWeatherList(wx);
      setItineraryDays(itin.itinerary_days);
      setActivities(itin.activities);
      setSimulations(sims);
      setWxForm((p) => ({ ...p, forecast_date: t.start_date || '2026-12-26' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tripId]);

  const handleSaveSnapshot = async (e) => {
    e.preventDefault();
    setSavingWx(true);
    try {
      await weatherService.saveWeatherSnapshot({
        trip_id: tripId,
        ...wxForm,
      });
      setAddModalOpen(false);
      showToast('Weather snapshot saved successfully!', 'success');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingWx(false);
    }
  };

  const handleAcceptWeatherUpdate = async (act, suggestion, simId) => {
    setApplyingId(act.activity_id);
    try {
      await itineraryService.reviseItineraryDay({
        trip_id: tripId,
        day_number: act.day_number,
        new_title:
          suggestion?.revised_title ||
          `Day ${act.day_number} Weather-Adapted Plan`,
        change_reason: 'WEATHER_UPDATE',
        generated_by: 'AI_ENGINE',
        actor_user_id: profile?.user_id,
        replaced_activity_id: act.activity_id,
        source_simulation_id: simId,
        replacement_activity: {
          activity_name:
            suggestion?.alternative_name ||
            `Indoor Cultural & Warm Cafe Alternative (${act.location_name})`,
          description:
            suggestion?.reason ||
            'Mock weather-resilient replacement scheduled in place of weather-risk activity.',
          start_time: suggestion?.start_time || act.start_time,
          end_time: suggestion?.end_time || act.end_time,
          estimated_cost: suggestion?.estimated_cost ?? Math.round(Number(act.estimated_cost || 0) * 0.65),
          location_name: suggestion?.location_name || act.location_name,
          suitability_reason: 'Sheltered indoor/low-wind venue verified for winter conditions.',
        },
      });
      showToast(
        `Day ${act.day_number} revised! Previous version archived to ITINERARY_HISTORY.`,
        'success'
      );
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setApplyingId('');
    }
  };

  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const affectedActivities = activities.filter(
    (a) => !a.weather_suitable && a.status !== 'REPLACED'
  );

  // Build suggestion map from simulations if available
  const suggestionByActivity = {};
  simulations.forEach((sim) => {
    (sim.suggested_alternatives || []).forEach((alt) => {
      suggestionByActivity[alt.replaced_activity_id] = {
        ...alt,
        simulation_id: sim.simulation_id,
        revised_title: sim.revised_itinerary?.[0]?.title,
      };
    });
  });

  return (
    <SkeletonHandoff loading={loading} skeletonCount={2}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <TripSubNav tripId={tripId} />

        {trip && (
          <DestinationBackdrop
            destinationId={trip.destination_id}
            label={trip.trip_name}
            height={165}
          >
            <div style={{ padding: '24px 28px', minHeight: 165, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <Badge variant="gold" style={{ marginBottom: 8 }}>Mock Weather Intelligence</Badge>
                <h1 style={{ color: '#FFFFFF', fontSize: '1.55rem' }}>
                  {trip.trip_name} — Weather & Adaptive Updates
                </h1>
                <p style={{ color: '#DCEBFA', fontSize: '0.88rem', marginTop: 4 }}>
                  Destination-specific forecasts & weather-based itinerary revision review.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Button variant="secondary" size="sm" onClick={handleAiWeatherAnalyze} disabled={aiWxLoading}>
                  <Sparkles size={15} /> {aiWxLoading ? 'Analyzing...' : 'AI Weather Check'}
                </Button>
                <Button variant="outline" size="sm" onClick={handleAiReplan} disabled={aiWxLoading}>
                  <RefreshCw size={15} /> AI Replan Proposal
                </Button>
                <Button variant="accent" size="sm" onClick={() => setAddModalOpen(true)}>
                  <Plus size={15} /> Log Mock Weather Snapshot
                </Button>
              </div>
            </div>
          </DestinationBackdrop>
        )}

        {aiWxResult && (
          <Card title="AI Weather Intelligence" action={<Badge variant="glacier">{aiWxResult.weather_data_available ? 'Live Open-Meteo Data' : 'Weather Unavailable'}</Badge>}>
            <p style={{ fontSize: '0.9rem', marginBottom: 10 }}>{aiWxResult.weather_summary}</p>
            <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: 10 }}>{aiWxResult.data_source_note}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(aiWxResult.evaluations || []).map((ev, idx) => (
                <div key={idx} style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid var(--color-border)', background: 'var(--color-surface-elevated)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>{ev.activity_title}</strong>
                    <Badge variant={ev.suitability === 'Suitable' ? 'success' : ev.suitability === 'Caution' ? 'gold' : 'danger'}>{ev.suitability}</Badge>
                  </div>
                  <div style={{ fontSize: '0.84rem' }}>{ev.reason}</div>
                  {ev.alternative_activity && <div style={{ fontSize: '0.82rem', color: 'var(--color-secondary-dark)', marginTop: 4 }}>Alternative: {ev.alternative_activity}</div>}
                </div>
              ))}
            </div>
          </Card>
        )}

        {aiReplanResult && (
          <Card title="AI Replanning Proposal (Review Before Applying)" action={<Badge variant="gold">Requires Confirmation</Badge>}>
            <p style={{ fontSize: '0.88rem', marginBottom: 8 }}>{aiReplanResult.weather_summary}</p>
            <div style={{ fontSize: '0.82rem', marginBottom: 10 }}>
              Original Est: {formatMoney(aiReplanResult.original_estimated_budget, trip?.currency || 'INR')} → Revised Est: {formatMoney(aiReplanResult.revised_estimated_budget, trip?.currency || 'INR')}
            </div>
            {(aiReplanResult.changes || []).map((ch, idx) => (
              <div key={idx} style={{ padding: '8px 10px', marginBottom: 6, borderRadius: 8, border: '1px solid var(--color-border)' }}>
                <strong>Day {ch.day_number} ({ch.change_type}):</strong> {ch.original_activity} → <strong>{ch.revised_activity}</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{ch.reason}</div>
              </div>
            ))}
          </Card>
        )}

      {/* Weather Forecast Cards */}
      <div>
        <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Forecast Snapshots</h2>
        {weatherList.length === 0 ? (
          <EmptyState
            icon={CloudSnow}
            title="No weather snapshots recorded"
            description="Log a mock forecast snapshot for this trip to inspect temperature, wind, and precipitation."
            action={<Button onClick={() => setAddModalOpen(true)}>Log Snapshot</Button>}
          />
        ) : (
          <div className="grid-cards-3">
            {weatherList.map((wx) => (
              <Card
                key={wx.weather_id}
                style={{
                  borderTop: `4px solid ${
                    wx.precipitation_probability >= 60 || wx.wind_speed >= 30
                      ? '#D97706'
                      : '#65A9D8'
                  }`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--color-heading)' }}>
                      {formatDate(wx.forecast_date)}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                      {wx.weather_condition}
                    </div>
                  </div>
                  {wx.is_decision_snapshot && (
                    <Badge variant="gold">Decision Snapshot</Badge>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, margin: '10px 0 14px' }}>
                  <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-heading)', fontFamily: 'var(--font-display)' }}>
                    {wx.temperature}°C
                  </span>
                  <span style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Thermometer size={14} /> Feels like {wx.feels_like}°C
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--color-surface-subtle)',
                    border: '1px solid var(--color-border)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Droplets size={15} color="var(--color-secondary-dark)" />
                    <span>Precip: <strong>{wx.precipitation_probability}%</strong></span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Wind size={15} color="var(--color-secondary-dark)" />
                    <span>Wind: <strong>{wx.wind_speed} km/h</strong></span>
                  </div>
                </div>

                <div style={{ marginTop: 12, fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
                  <div>Source: <code>{wx.source}</code></div>
                  <div>Fetched: {formatDateTime(wx.fetched_at)}</div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Weather-Based Itinerary Updates Section */}
      <Card
        title="Weather-Based Itinerary Updates (Mock Advisory Review)"
        action={<Badge variant="gold">Illustrative Mock Decision Data</Badge>}
      >
        {affectedActivities.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', color: 'var(--color-success)' }}>
            <CheckCircle2 size={22} />
            <div>
              <strong>All active activities are currently marked weather-suitable.</strong>
              <div style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                You can inspect past revisions in the Itinerary Version History or browse What-If Weather Simulations.
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {affectedActivities.map((act) => {
              const dayObj = itineraryDays.find((d) => d.day_number === act.day_number);
              const currentVer = dayObj?.version || 1;
              const suggestion = suggestionByActivity[act.activity_id];

              return (
                <div
                  key={act.activity_id}
                  style={{
                    padding: 18,
                    borderRadius: 14,
                    border: '1px solid rgba(217, 119, 6, 0.35)',
                    background: 'var(--color-accent-soft)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <Badge variant="danger">
                          <AlertTriangle size={12} /> Day {act.day_number} Affected
                        </Badge>
                        <Badge variant="navy">
                          Version v{currentVer} → v{currentVer + 1}
                        </Badge>
                      </div>
                      <h3 style={{ fontSize: '1.08rem' }}>{act.activity_name}</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--color-accent-text)', marginTop: 4 }}>
                        <strong>Suitability Reason:</strong>{' '}
                        {act.suitability_reason || 'Flagged unsuitable due to winter weather forecast.'}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--color-surface-subtle)',
                        border: '1px solid var(--color-border)',
                      }}
                    >
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--color-danger)', textTransform: 'uppercase' }}>
                        Previous Activity (v{currentVer})
                      </div>
                      <div style={{ fontWeight: 700, marginTop: 4 }}>{act.activity_name}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                        {act.start_time}–{act.end_time} · {act.location_name}
                      </div>
                      <div style={{ fontWeight: 700, marginTop: 4 }}>
                        {formatMoney(act.estimated_cost, act.currency)}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--color-success-soft)',
                        border: '1px solid rgba(74, 222, 128, 0.35)',
                      }}
                    >
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--color-success)', textTransform: 'uppercase' }}>
                        Suggested Alternative (v{currentVer + 1})
                      </div>
                      <div style={{ fontWeight: 700, marginTop: 4 }}>
                        {suggestion?.alternative_name ||
                          `Indoor Cultural & Warm Cafe Alternative (${act.location_name})`}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                        {suggestion?.start_time || act.start_time}–{suggestion?.end_time || act.end_time} ·{' '}
                        {suggestion?.location_name || act.location_name}
                      </div>
                      <div style={{ fontWeight: 700, marginTop: 4, color: 'var(--color-success)' }}>
                        {formatMoney(
                          suggestion?.estimated_cost ?? Math.round(Number(act.estimated_cost || 0) * 0.65),
                          act.currency
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                    <Link to={`/trips/${tripId}/itinerary`}>
                      <Button variant="outline" size="sm">
                        Inspect Day {act.day_number} Timeline <ArrowRight size={14} />
                      </Button>
                    </Link>
                    <ProgressActionButton
                      variant="primary"
                      size="sm"
                      disabled={applyingId === act.activity_id}
                      loadingLabel="Applying Update..."
                      successLabel="Updated!"
                      onAction={() =>
                        handleAcceptWeatherUpdate(act, suggestion, suggestion?.simulation_id)
                      }
                    >
                      <RefreshCw size={14} />
                      {`Accept & Update to v${currentVer + 1}`}
                    </ProgressActionButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Log Mock Weather Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Log Mock Weather Snapshot (WEATHER)"
      >
        <form onSubmit={handleSaveSnapshot} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input
            label="Forecast Date"
            type="date"
            required
            value={wxForm.forecast_date}
            onChange={(e) => setWxForm((p) => ({ ...p, forecast_date: e.target.value }))}
          />
          <div className="form-grid-2">
            <Input
              label="Temperature (°C)"
              type="number"
              step="0.1"
              required
              value={wxForm.temperature}
              onChange={(e) => setWxForm((p) => ({ ...p, temperature: e.target.value }))}
            />
            <Input
              label="Feels Like (°C)"
              type="number"
              step="0.1"
              required
              value={wxForm.feels_like}
              onChange={(e) => setWxForm((p) => ({ ...p, feels_like: e.target.value }))}
            />
          </div>
          <div className="form-grid-2">
            <Input
              label="Precipitation Probability (%)"
              type="number"
              min={0}
              max={100}
              required
              value={wxForm.precipitation_probability}
              onChange={(e) =>
                setWxForm((p) => ({ ...p, precipitation_probability: e.target.value }))
              }
            />
            <Input
              label="Wind Speed (km/h)"
              type="number"
              min={0}
              step="0.1"
              required
              value={wxForm.wind_speed}
              onChange={(e) => setWxForm((p) => ({ ...p, wind_speed: e.target.value }))}
            />
          </div>
          <Input
            label="Weather Condition"
            required
            value={wxForm.weather_condition}
            onChange={(e) => setWxForm((p) => ({ ...p, weather_condition: e.target.value }))}
          />
          <div className="form-grid-2">
            <Select
              label="Weather Source"
              value={wxForm.source}
              onChange={(e) => setWxForm((p) => ({ ...p, source: e.target.value }))}
              options={[
                { value: 'MOCK_OPEN_METEO', label: 'MOCK_OPEN_METEO' },
                { value: 'MOCK_YR_NO', label: 'MOCK_YR_NO' },
                { value: 'MOCK_IMD', label: 'MOCK_IMD' },
              ]}
            />
            <Select
              label="Decision Snapshot?"
              value={String(wxForm.is_decision_snapshot)}
              onChange={(e) =>
                setWxForm((p) => ({
                  ...p,
                  is_decision_snapshot: e.target.value === 'true',
                }))
              }
              options={[
                { value: 'false', label: 'No (TTL Cached)' },
                { value: 'true', label: 'Yes (Pinned Decision)' },
              ]}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingWx}>
              {savingWx ? 'Saving...' : 'Save Weather Snapshot'}
            </Button>
          </div>
        </form>
      </Modal>
      </div>
    </SkeletonHandoff>
  );
}
