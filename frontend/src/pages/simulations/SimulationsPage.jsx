import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  CloudSnow,
  Wind,
  Thermometer,
  ArrowRight,
  Plus,
  Eye,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { simulationService } from '../../services/simulations/simulationService';
import { tripService } from '../../services/trips/tripService';
import { itineraryService } from '../../services/trips/itineraryService';
import { aiService } from '../../services/ai/aiService';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input, Select } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { CardSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatDateTime, formatMoney } from '../../utils/formatters';

export function SimulationsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [simulations, setSimulations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [tripFilter, setTripFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('cards');
  const [selectedSim, setSelectedSim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Mock Simulation modal
  const [createOpen, setCreateOpen] = useState(false);
  const [aiSimLoading, setAiSimLoading] = useState(false);
  const [aiSimResult, setAiSimResult] = useState(null);
  const [aiScenario, setAiScenario] = useState('heavy_snowfall');
  const [simForm, setSimForm] = useState({
    trip_id: '',
    scenario_name: '',
    scenario_type: 'BLIZZARD_SHIFT',
    sim_temp: -10,
    sim_wind: 42,
    sim_precip: 85,
    sim_condition: 'Severe Blizzard Warning',
    alternative_name: 'Heated Indoor Museum & Warm Cafe Plan',
    revised_budget: 35000,
  });

  const loadData = async () => {
    if (!profile?.user_id) return;
    setLoading(true);
    setError('');
    try {
      const [sims, userTrips] = await Promise.all([
        simulationService.listAllUserSimulations(profile.user_id),
        tripService.listUserTrips(profile.user_id),
      ]);
      setSimulations(sims);
      setTrips(userTrips);
      if (userTrips.length > 0) {
        setSimForm((p) => ({
          ...p,
          trip_id: userTrips[0].trip_id,
          revised_budget: Math.round(Number(userTrips[0].total_budget || 35000) * 0.9),
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [profile?.user_id]);

  const handleCreateSim = async (e) => {
    e.preventDefault();
    if (!simForm.trip_id || !simForm.scenario_name.trim()) {
      showToast('Select a trip and enter a scenario name.', 'warning');
      return;
    }
    const trip = trips.find((t) => t.trip_id === simForm.trip_id);
    try {
      await simulationService.createSimulation({
        trip_id: simForm.trip_id,
        scenario_name: simForm.scenario_name,
        scenario_type: simForm.scenario_type,
        original_weather: {
          forecast_date: trip?.start_date || '2026-12-26',
          temperature: 1.5,
          feels_like: -1.5,
          precipitation_probability: 15,
          wind_speed: 12,
          weather_condition: 'Clear & Crisp',
        },
        simulated_weather: {
          forecast_date: trip?.start_date || '2026-12-26',
          temperature: Number(simForm.sim_temp),
          feels_like: Number(simForm.sim_temp) - 6,
          precipitation_probability: Number(simForm.sim_precip),
          wind_speed: Number(simForm.sim_wind),
          weather_condition: simForm.sim_condition,
        },
        affected_activities: ['Mock Outdoor Ridge Activity'],
        suggested_alternatives: [
          {
            alternative_name: simForm.alternative_name,
            reason: 'Illustrative mock simulation fallback for severe weather.',
            estimated_cost: 2200,
          },
        ],
        revised_itinerary: [
          {
            day_number: 1,
            title: `${simForm.scenario_name} — Adapted Day`,
            total_day_cost: 4800,
            version: 2,
          },
        ],
        original_budget: trip?.total_budget || 40000,
        revised_budget: simForm.revised_budget,
        currency: trip?.currency || 'INR',
      });
      setCreateOpen(false);
      showToast('Mock what-if weather simulation logged.', 'success');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRunAiSimulation = async () => {
    const targetTripId = tripFilter !== 'ALL' ? tripFilter : trips[0]?.trip_id;
    const trip = trips.find((t) => t.trip_id === targetTripId);
    if (!trip) {
      showToast('Create or select a trip first to run an AI simulation.', 'warning');
      return;
    }
    setAiSimLoading(true);
    try {
      let itinDays = [];
      try {
        const itin = await itineraryService.getItinerary(trip.trip_id);
        itinDays = itin?.days || [];
      } catch {
        itinDays = [];
      }
      const res = await aiService.simulateWeather({
        trip_id: trip.trip_id,
        scenario: aiScenario,
        destination: trip.destination_name,
        original_days: itinDays,
      });
      setAiSimResult(res);
      showToast('Hypothetical AI weather simulation ready.', 'success');
    } catch (err) {
      showToast(err.message || 'AI simulation failed.', 'error');
    } finally {
      setAiSimLoading(false);
    }
  };

  const tripMap = Object.fromEntries(trips.map((t) => [t.trip_id, t]));
  const filtered = simulations.filter((s) => {
    if (tripFilter !== 'ALL' && s.trip_id !== tripFilter) return false;
    if (typeFilter !== 'ALL' && s.scenario_type !== typeFilter) return false;
    return true;
  });

  return (
    <div className="anim-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">What-If Weather Simulations</h1>
          <p className="page-subtitle">
            Browse <code>SIMULATION</code> history comparing original vs simulated weather, alternatives, and budget impact.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            variant={viewMode === 'cards' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('cards')}
          >
            <LayoutGrid size={15} /> Cards
          </Button>
          <Button
            variant={viewMode === 'table' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('table')}
          >
            <TableIcon size={15} /> Table
          </Button>
          <select
            value={aiScenario}
            onChange={(e) => setAiScenario(e.target.value)}
            aria-label="What-If AI Scenario"
            style={{
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid var(--color-border)',
              background: 'var(--color-surface-elevated)',
              color: 'var(--color-heading)',
              fontSize: '0.82rem',
            }}
          >
            <option value="heavy_snowfall">Heavy Snowfall</option>
            <option value="blizzard">Blizzard</option>
            <option value="sudden_temperature_drop">Sudden Temp Drop</option>
            <option value="road_closure">Road Closure</option>
            <option value="rainfall">Rainfall</option>
            <option value="clear_skies">Clear Skies</option>
          </select>
          <Button variant="secondary" size="sm" onClick={handleRunAiSimulation} disabled={aiSimLoading}>
            <Sparkles size={15} /> {aiSimLoading ? 'Simulating...' : 'Run AI What-If'}
          </Button>
          <Button variant="accent" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> Log Mock Simulation
          </Button>
        </div>
      </div>

      {aiSimResult && (
        <Card title={aiSimResult.label} action={<Badge variant="gold">HYPOTHETICAL</Badge>}>
          <p style={{ fontSize: '0.88rem', marginBottom: 8 }}>{aiSimResult.scenario_description}</p>
          <div style={{ fontSize: '0.82rem', marginBottom: 10 }}>
            Estimated Budget Impact: <strong>{aiSimResult.estimated_budget_impact >= 0 ? '+' : ''}{formatMoney(aiSimResult.estimated_budget_impact, 'INR')}</strong>
          </div>
          {(aiSimResult.changes || []).map((c, idx) => (
            <div key={idx} style={{ padding: '8px 10px', marginBottom: 6, borderRadius: 8, border: '1px solid var(--color-border)' }}>
              <strong>Day {c.day_number} ({c.change_type}):</strong> {c.original_activity} → <strong>{c.revised_activity}</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{c.reason}</div>
            </div>
          ))}
        </Card>
      )}

      <Card>
        <div className="form-grid-2">
          <Select
            label="Filter by Trip"
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
          >
            <option value="ALL">All Trips</option>
            {trips.map((t) => (
              <option key={t.trip_id} value={t.trip_id}>
                {t.trip_name}
              </option>
            ))}
          </Select>
          <Select
            label="Scenario Type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Scenario Types' },
              { value: 'BLIZZARD_SHIFT', label: 'BLIZZARD_SHIFT' },
              { value: 'ROAD_CLOSURE', label: 'ROAD_CLOSURE' },
              { value: 'HIGH_WIND', label: 'HIGH_WIND' },
            ]}
          />
        </div>
      </Card>

      {loading ? (
        <CardSkeleton count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No simulation history found"
          description="Log a mock what-if weather simulation to explore how itineraries and budgets adapt."
          action={<Button onClick={() => setCreateOpen(true)}>Create Mock Simulation</Button>}
        />
      ) : viewMode === 'cards' ? (
        <div className="grid-cards-2">
          {filtered.map((sim, idx) => {
            const trip = tripMap[sim.trip_id];
            const budgetDelta = Number(sim.revised_budget) - Number(sim.original_budget);
            return (
              <motion.div
                key={sim.simulation_id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5, scale: 1.015 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <Card
                  interactive
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    height: '100%',
                    boxShadow: '0 10px 28px -10px rgba(37, 99, 235, 0.2)',
                  }}
                >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <Badge variant="gold">{sim.scenario_type}</Badge>
                  <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                    {formatDateTime(sim.created_at)}
                  </span>
                </div>

                <div>
                  <h2 style={{ fontSize: '1.14rem' }}>{sim.scenario_name}</h2>
                  <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 3 }}>
                    Trip:{' '}
                    <Link to={`/trips/${sim.trip_id}`} style={{ color: 'var(--color-secondary-dark)', fontWeight: 600 }}>
                      {trip?.trip_name || sim.trip_id}
                    </Link>
                  </div>
                </div>

                <div className="form-grid-2" style={{ gap: 10 }}>
                  <div style={{ padding: 10, borderRadius: 10, background: 'var(--color-surface-subtle)', border: '1px solid var(--color-border)' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                      ORIGINAL WEATHER
                    </div>
                    <div style={{ fontWeight: 700, marginTop: 3 }}>
                      {sim.original_weather?.temperature}°C · {sim.original_weather?.weather_condition}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      Wind {sim.original_weather?.wind_speed} km/h · Precip{' '}
                      {sim.original_weather?.precipitation_probability}%
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 10, background: 'var(--color-danger-soft)', border: '1px solid rgba(248, 113, 113, 0.35)' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-danger)' }}>
                      SIMULATED WEATHER
                    </div>
                    <div style={{ fontWeight: 700, marginTop: 3, color: 'var(--color-heading)' }}>
                      {sim.simulated_weather?.temperature}°C · {sim.simulated_weather?.weather_condition}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      Wind {sim.simulated_weather?.wind_speed} km/h · Precip{' '}
                      {sim.simulated_weather?.precipitation_probability}%
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem' }}>
                  <div>
                    <span style={{ color: 'var(--color-text-muted)' }}>Budget Impact: </span>
                    <strong>
                      {formatMoney(sim.original_budget, sim.currency)} →{' '}
                      {formatMoney(sim.revised_budget, sim.currency)}
                    </strong>
                  </div>
                  <Badge variant={budgetDelta <= 0 ? 'success' : 'warning'}>
                    {budgetDelta <= 0 ? 'Saves ' : '+'}
                    {formatMoney(Math.abs(budgetDelta), sim.currency)}
                  </Badge>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {sim.affected_activities?.length || 0} affected ·{' '}
                    {sim.suggested_alternatives?.length || 0} alternative(s)
                  </span>
                  <Button variant="primary" size="sm" onClick={() => setSelectedSim(sim)}>
                    <Eye size={14} /> Inspect Scenario
                  </Button>
                </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="wt-table-wrap">
          <table className="wt-table">
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Type</th>
                <th>Trip</th>
                <th>Original → Simulated</th>
                <th>Original Budget</th>
                <th>Revised Budget</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sim) => (
                <tr key={sim.simulation_id}>
                  <td style={{ fontWeight: 700 }}>{sim.scenario_name}</td>
                  <td><Badge variant="gold">{sim.scenario_type}</Badge></td>
                  <td>{tripMap[sim.trip_id]?.trip_name || sim.trip_id}</td>
                  <td>
                    {sim.original_weather?.temperature}°C → {sim.simulated_weather?.temperature}°C (
                    {sim.simulated_weather?.weather_condition})
                  </td>
                  <td>{formatMoney(sim.original_budget, sim.currency)}</td>
                  <td style={{ fontWeight: 700 }}>{formatMoney(sim.revised_budget, sim.currency)}</td>
                  <td>
                    <Button variant="outline" size="sm" onClick={() => setSelectedSim(sim)}>
                      Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Simulation Detail Modal */}
      <Modal
        open={Boolean(selectedSim)}
        onClose={() => setSelectedSim(null)}
        title={selectedSim?.scenario_name || 'Simulation Details'}
        size="lg"
      >
        {selectedSim && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Badge variant="gold">{selectedSim.scenario_type}</Badge>
              <Badge variant="navy">{selectedSim.simulation_id}</Badge>
            </div>

            <div>
              <h3 style={{ fontSize: '0.95rem', marginBottom: 8 }}>Suggested Alternatives</h3>
              {(selectedSim.suggested_alternatives || []).map((alt, i) => (
                <div
                  key={i}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--color-surface-subtle)',
                    border: '1px solid var(--color-border)',
                    marginBottom: 8,
                  }}
                >
                  <div style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
                    {alt.alternative_name}
                  </div>
                  {alt.replaced_activity_name && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-danger)' }}>
                      Replaces: {alt.replaced_activity_name}
                    </div>
                  )}
                  <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                    {alt.reason}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <h3 style={{ fontSize: '0.95rem', marginBottom: 8 }}>Revised Itinerary Output</h3>
              {(selectedSim.revised_itinerary || []).map((rev, i) => (
                <div
                  key={i}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>
                    <strong>Day {rev.day_number}:</strong> {rev.title} (v{rev.version})
                  </span>
                  <strong>{formatMoney(rev.total_day_cost, selectedSim.currency)}</strong>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
              <div>
                Budget:{' '}
                <strong>
                  {formatMoney(selectedSim.original_budget, selectedSim.currency)} →{' '}
                  {formatMoney(selectedSim.revised_budget, selectedSim.currency)}
                </strong>
              </div>
              <Link to={`/trips/${selectedSim.trip_id}/weather`} onClick={() => setSelectedSim(null)}>
                <Button size="sm">
                  Open Trip Weather <ArrowRight size={14} />
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>

      {/* Log Mock Simulation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log Mock What-If Simulation (SIMULATION)"
      >
        <form onSubmit={handleCreateSim} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Select
            label="Target Trip"
            value={simForm.trip_id}
            onChange={(e) => setSimForm((p) => ({ ...p, trip_id: e.target.value }))}
          >
            {trips.map((t) => (
              <option key={t.trip_id} value={t.trip_id}>
                {t.trip_name}
              </option>
            ))}
          </Select>
          <Input
            label="Scenario Name"
            required
            value={simForm.scenario_name}
            onChange={(e) => setSimForm((p) => ({ ...p, scenario_name: e.target.value }))}
            placeholder="e.g. Afternoon Blizzard Reroute"
          />
          <div className="form-grid-2">
            <Select
              label="Scenario Type"
              value={simForm.scenario_type}
              onChange={(e) => setSimForm((p) => ({ ...p, scenario_type: e.target.value }))}
              options={[
                { value: 'BLIZZARD_SHIFT', label: 'BLIZZARD_SHIFT' },
                { value: 'ROAD_CLOSURE', label: 'ROAD_CLOSURE' },
                { value: 'HIGH_WIND', label: 'HIGH_WIND' },
              ]}
            />
            <Input
              label="Simulated Condition"
              value={simForm.sim_condition}
              onChange={(e) => setSimForm((p) => ({ ...p, sim_condition: e.target.value }))}
            />
          </div>
          <div className="form-grid-2">
            <Input
              label="Simulated Temp (°C)"
              type="number"
              value={simForm.sim_temp}
              onChange={(e) => setSimForm((p) => ({ ...p, sim_temp: e.target.value }))}
            />
            <Input
              label="Simulated Wind (km/h)"
              type="number"
              value={simForm.sim_wind}
              onChange={(e) => setSimForm((p) => ({ ...p, sim_wind: e.target.value }))}
            />
          </div>
          <div className="form-grid-2">
            <Input
              label="Suggested Alternative"
              value={simForm.alternative_name}
              onChange={(e) => setSimForm((p) => ({ ...p, alternative_name: e.target.value }))}
            />
            <Input
              label="Revised Budget"
              type="number"
              min={0}
              value={simForm.revised_budget}
              onChange={(e) => setSimForm((p) => ({ ...p, revised_budget: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Mock Simulation</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
