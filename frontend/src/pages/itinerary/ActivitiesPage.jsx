import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Clock, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { itineraryService } from '../../services/trips/itineraryService';
import { tripService } from '../../services/trips/tripService';
import { TripSubNav } from '../../components/navigation/TripSubNav';
import { Card } from '../../components/common/Card';
import { Select } from '../../components/common/Input';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { CardSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatMoney } from '../../utils/formatters';

export function ActivitiesPage() {
  const { tripId } = useParams();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [activities, setActivities] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [weatherFilter, setWeatherFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [t, itin] = await Promise.all([
        tripService.getTrip(tripId),
        itineraryService.getItinerary(tripId),
      ]);
      if (!t) throw new Error('Trip not found.');
      setTrip(t);
      setActivities(itin.activities);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tripId]);

  const handleStatusToggle = async (act, newStatus) => {
    try {
      await itineraryService.updateActivity(
        tripId,
        act.activity_id,
        { status: newStatus },
        profile?.user_id
      );
      showToast(`"${act.activity_name}" marked ${newStatus}.`, 'success');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <CardSkeleton count={2} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const filtered = activities.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (weatherFilter === 'SUITABLE' && !a.weather_suitable) return false;
    if (weatherFilter === 'AT_RISK' && a.weather_suitable) return false;
    return true;
  });

  return (
    <div className="anim-fade-up">
      <TripSubNav tripId={tripId} />

      <div className="page-header">
        <div>
          <h1 className="page-title">{trip?.trip_name} — All Activities</h1>
          <p className="page-subtitle">
            Complete <code>ACTIVITY</code> list across all days with status & weather-suitability filters.
          </p>
        </div>
        <Link to={`/trips/${tripId}/itinerary`}>
          <Button variant="primary" size="sm">
            Manage in Timeline
          </Button>
        </Link>
      </div>

      <Card style={{ marginBottom: 18 }}>
        <div className="form-grid-2">
          <Select
            label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Activity Statuses' },
              { value: 'PLANNED', label: 'PLANNED' },
              { value: 'CONFIRMED', label: 'CONFIRMED' },
              { value: 'COMPLETED', label: 'COMPLETED' },
              { value: 'REPLACED', label: 'REPLACED' },
              { value: 'CANCELLED', label: 'CANCELLED' },
            ]}
          />
          <Select
            label="Weather Suitability"
            value={weatherFilter}
            onChange={(e) => setWeatherFilter(e.target.value)}
            options={[
              { value: 'ALL', label: 'All Activities' },
              { value: 'SUITABLE', label: 'Weather Suitable Only' },
              { value: 'AT_RISK', label: 'Weather Risk Only' },
            ]}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activities match filters"
          description="Adjust your filters or add activities inside the Itinerary tab."
        />
      ) : (
        <div className="wt-table-wrap">
          <table className="wt-table">
            <thead>
              <tr>
                <th>Day & Time</th>
                <th>Activity</th>
                <th>Location</th>
                <th>Weather Suitability</th>
                <th>Cost</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((act) => (
                <tr key={act.activity_id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--color-heading)' }}>
                      Day {act.day_number}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> {act.start_time}–{act.end_time}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{act.activity_name}</div>
                    {act.suitability_reason && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                        {act.suitability_reason}
                      </div>
                    )}
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.84rem' }}>
                      <MapPin size={13} /> {act.location_name}
                    </span>
                  </td>
                  <td>
                    {act.weather_suitable ? (
                      <Badge variant="success">
                        <CheckCircle2 size={12} /> Suitable
                      </Badge>
                    ) : (
                      <Badge variant="danger">
                        <AlertTriangle size={12} /> At Risk
                      </Badge>
                    )}
                  </td>
                  <td style={{ fontWeight: 700 }}>
                    {formatMoney(act.estimated_cost, act.currency)}
                  </td>
                  <td>
                    {act.status === 'REPLACED' ? (
                      <StatusBadge status="REPLACED" />
                    ) : (
                      <select
                        className="wt-select"
                        style={{ padding: '5px 8px', fontSize: '0.8rem', minWidth: 120 }}
                        value={act.status}
                        onChange={(e) => handleStatusToggle(act, e.target.value)}
                      >
                        <option value="PLANNED">PLANNED</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
