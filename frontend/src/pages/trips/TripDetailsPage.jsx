import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Edit3,
  Trash2,
  CalendarRange,
  CloudSnow,
  Wallet,
  Backpack,
  MapPin,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import { tripService } from '../../services/trips/tripService';
import { destinationService } from '../../services/destinations/destinationService';
import { itineraryService } from '../../services/trips/itineraryService';
import { budgetService } from '../../services/budget/budgetService';
import { packingService } from '../../services/trips/packingService';
import { weatherService } from '../../services/weather/weatherService';
import { DestinationBackdrop } from '../../components/destinations/DestinationBackdrop';
import { HoldToConfirmButton, SkeletonHandoff, TabPillGlide } from '../../components/animations';
import { TripSubNav } from '../../components/navigation/TripSubNav';
import { LeafletMap } from '../../components/common/LeafletMap';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Input, Select } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { ErrorState } from '../../components/common/ErrorState';
import { daysBetween, formatDate, formatDateTime, formatMoney } from '../../utils/formatters';
import { validateTripForm } from '../../utils/validators';

export function TripDetailsPage() {
  const { tripId } = useParams();
  const { profile } = useAuth();
  const { showToast } = useToast();
  const { setSceneId } = useDynamicBackground();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);
  const [destination, setDestination] = useState(null);
  const [allDestinations, setAllDestinations] = useState([]);
  const [stats, setStats] = useState({ days: 0, acts: 0, wx: 0, packed: 0, packTotal: 0, latestCost: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [t, dests, itin, budgets, pack, wx] = await Promise.all([
        tripService.getTrip(tripId),
        destinationService.listDestinations(),
        itineraryService.getItinerary(tripId),
        budgetService.listBudgetHistory(tripId),
        packingService.listPackingItems(tripId),
        weatherService.listWeatherForTrip(tripId),
      ]);
      if (!t) throw new Error('Trip not found or archived.');
      setTrip(t);
      if (t.destination_id) setSceneId(t.destination_id);
      setAllDestinations(dests);
      setDestination(dests.find((d) => d.destination_id === t.destination_id) || null);
      setStats({
        days: itin.itinerary_days.length,
        acts: itin.activities.filter((a) => a.status !== 'REPLACED').length,
        wx: wx.length,
        packed: pack.filter((p) => p.is_completed).length,
        packTotal: pack.length,
        latestCost: budgets[0]?.total_cost || 0,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tripId]);

  const openEditModal = () => {
    setEditForm({
      trip_name: trip.trip_name || '',
      starting_city: trip.starting_city || '',
      destination_id: trip.destination_id || '',
      start_date: trip.start_date || '',
      end_date: trip.end_date || '',
      travellers: trip.travellers || 1,
      total_budget: trip.total_budget || 0,
      currency: trip.currency || 'INR',
      trip_status: trip.trip_status || 'PLANNED',
      interests: trip.interests || [],
    });
    setEditErrors({});
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const nextErrors = validateTripForm(editForm);
    setEditErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const updated = await tripService.updateTrip(trip.trip_id, {
        actor_user_id: profile.user_id,
        expected_item_version: trip.item_version,
        updates: editForm,
      });
      setTrip(updated);
      setDestination(allDestinations.find((d) => d.destination_id === updated.destination_id) || null);
      setEditOpen(false);
      showToast('Trip updated (optimistic item_version incremented).', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const updated = await tripService.updateTrip(trip.trip_id, {
        actor_user_id: profile.user_id,
        expected_item_version: trip.item_version,
        updates: { trip_status: newStatus },
      });
      setTrip(updated);
      showToast(`Trip status changed to ${newStatus}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTrip = async () => {
    setDeleting(true);
    try {
      await tripService.deleteTrip(trip.trip_id, { actor_user_id: profile.user_id });
      showToast('Trip archived and removed from active list.', 'info');
      navigate('/trips');
    } catch (err) {
      showToast(err.message, 'error');
      setDeleting(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const durationDays = trip ? daysBetween(trip.start_date, trip.end_date) : 0;

  return (
    <SkeletonHandoff loading={loading} skeletonCount={2}>
      {trip && (
        <div>
          <div style={{ marginBottom: 14 }}>
            <Link to="/trips">
              <Button variant="ghost" size="sm">
                <ArrowLeft size={16} /> Back to My Trips
              </Button>
            </Link>
          </div>

          <TripSubNav tripId={trip.trip_id} />
          <div className="mt-4">
            <LeafletMap
              destination={destination?.destination_name || trip.destination_name || trip.destination_id || 'Destination'}
              countryCode={destination?.country_code || ''}
            />
          </div>

          {/* Dynamic Destination Backdrop Hero */}
          <DestinationBackdrop
            destinationId={trip.destination_id}
            label={destination?.destination_name || trip.destination_id}
            height={270}
            style={{ marginBottom: 22 }}
          >
            <div
              style={{
                padding: '26px 28px',
                minHeight: 270,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <StatusBadge status={trip.trip_status} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={openEditModal}
                    style={{ background: 'rgba(255,255,255,0.88)' }}
                  >
                    <Edit3 size={14} /> Edit Trip
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteOpen(true)}
                    style={{ background: 'rgba(255,255,255,0.88)' }}
                  >
                    <Trash2 size={14} color="var(--color-danger)" /> Delete
                  </Button>
                </div>
              </div>

              <div>
                <h1 style={{ color: '#FFFFFF', fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}>
                  {trip.trip_name}
                </h1>
                <div style={{ color: '#DCEBFA', fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                  <MapPin size={15} color="#E5B45B" />
                  {trip.starting_city} → {destination?.destination_name || trip.destination_id} ·{' '}
                  {formatDate(trip.start_date)} to {formatDate(trip.end_date)} ({durationDays} days)
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, color: '#FFFFFF', fontSize: '0.9rem' }}>
                  <span>
                    <strong>Travellers:</strong> {trip.travellers}
                  </span>
                  <span>
                    <strong>Budget:</strong> {formatMoney(trip.total_budget, trip.currency)}
                  </span>
                  <span>
                    <strong>Latest Cost:</strong> {formatMoney(stats.latestCost, trip.currency)}
                  </span>
                </div>

                <TabPillGlide
                  dark
                  layoutGroupId={`trip-status-${trip.trip_id}`}
                  activeValue={trip.trip_status}
                  onChange={handleStatusChange}
                  tabs={[
                    { value: 'PLANNED', label: 'PLANNED' },
                    { value: 'ACTIVE', label: 'ACTIVE' },
                    { value: 'COMPLETED', label: 'COMPLETED' },
                  ]}
                />
              </div>
            </div>
          </DestinationBackdrop>

          {/* Module Shortcut Cards */}
          <div className="grid-stats" style={{ marginBottom: 22 }}>
            <Link to={`/trips/${trip.trip_id}/itinerary`}>
              <Card interactive>
                <CalendarRange size={22} color="var(--color-secondary-dark)" />
                <h3 style={{ marginTop: 10, fontSize: '1.05rem' }}>Itinerary Timeline</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {stats.days} planned days · {stats.acts} active activities
                </p>
              </Card>
            </Link>

            <Link to={`/trips/${trip.trip_id}/weather`}>
              <Card interactive>
                <CloudSnow size={22} color="var(--color-secondary-dark)" />
                <h3 style={{ marginTop: 10, fontSize: '1.05rem' }}>Weather & Updates</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {stats.wx} forecast snapshots & alerts
                </p>
              </Card>
            </Link>

            <Link to={`/trips/${trip.trip_id}/budget`}>
              <Card interactive>
                <Wallet size={22} color="var(--color-accent-dark)" />
                <h3 style={{ marginTop: 10, fontSize: '1.05rem' }}>Budget Breakdown</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {formatMoney(stats.latestCost, trip.currency)} of {formatMoney(trip.total_budget, trip.currency)}
                </p>
              </Card>
            </Link>

            <Link to={`/trips/${trip.trip_id}/packing`}>
              <Card interactive>
                <Backpack size={22} color="var(--color-success)" />
                <h3 style={{ marginTop: 10, fontSize: '1.05rem' }}>Smart Packing</h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {stats.packed} / {stats.packTotal} items packed
                </p>
              </Card>
            </Link>
          </div>

          <Card title="Trip Summary">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, fontSize: '0.9rem', marginBottom: 12 }}>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Trip Reference: </span>
                <code style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(14,165,233,0.12)', color: '#0369a1' }}>
                  {String(trip.trip_id || '').slice(-8).toUpperCase()}
                </code>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Plan Version: </span>
                <strong>v{trip.item_version}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>Last Updated: </span>
                <span>{formatDateTime(trip.updated_at)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(trip.interests || []).map((tag) => (
                <Badge key={tag} variant="glacier">
                  #{tag}
                </Badge>
              ))}
            </div>
          </Card>

          {/* Edit Trip Modal */}
          <Modal
            open={editOpen}
            onClose={() => setEditOpen(false)}
            title="Edit Trip Details"
            size="lg"
          >
            {editForm && (
              <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Input
                  label="Trip Name"
                  required
                  value={editForm.trip_name}
                  onChange={(e) => setEditForm((p) => ({ ...p, trip_name: e.target.value }))}
                  error={editErrors.trip_name}
                />
                <div className="form-grid-2">
                  <Input
                    label="Starting City"
                    required
                    value={editForm.starting_city}
                    onChange={(e) => setEditForm((p) => ({ ...p, starting_city: e.target.value }))}
                    error={editErrors.starting_city}
                  />
                  <Select
                    label="Destination"
                    value={editForm.destination_id}
                    onChange={(e) => setEditForm((p) => ({ ...p, destination_id: e.target.value }))}
                  >
                    {allDestinations.map((d) => (
                      <option key={d.destination_id} value={d.destination_id}>
                        {d.destination_name} ({d.country})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="form-grid-2">
                  <Input
                    label="Start Date"
                    type="date"
                    value={editForm.start_date}
                    onChange={(e) => setEditForm((p) => ({ ...p, start_date: e.target.value }))}
                    error={editErrors.start_date}
                  />
                  <Input
                    label="End Date"
                    type="date"
                    value={editForm.end_date}
                    onChange={(e) => setEditForm((p) => ({ ...p, end_date: e.target.value }))}
                    error={editErrors.end_date}
                  />
                </div>
                <div className="form-grid-2">
                  <Input
                    label="Travellers"
                    type="number"
                    min={1}
                    value={editForm.travellers}
                    onChange={(e) => setEditForm((p) => ({ ...p, travellers: e.target.value }))}
                    error={editErrors.travellers}
                  />
                  <Input
                    label="Total Budget"
                    type="number"
                    min={1}
                    value={editForm.total_budget}
                    onChange={(e) => setEditForm((p) => ({ ...p, total_budget: e.target.value }))}
                    error={editErrors.total_budget}
                  />
                </div>
                <div className="form-grid-2">
                  <Select
                    label="Currency"
                    value={editForm.currency}
                    onChange={(e) => setEditForm((p) => ({ ...p, currency: e.target.value }))}
                    options={[
                      { value: 'INR', label: 'INR' },
                      { value: 'USD', label: 'USD' },
                      { value: 'EUR', label: 'EUR' },
                      { value: 'CHF', label: 'CHF' },
                      { value: 'JPY', label: 'JPY' },
                      { value: 'CAD', label: 'CAD' },
                    ]}
                  />
                  <Select
                    label="Trip Status"
                    value={editForm.trip_status}
                    onChange={(e) => setEditForm((p) => ({ ...p, trip_status: e.target.value }))}
                    options={[
                      { value: 'PLANNED', label: 'PLANNED' },
                      { value: 'ACTIVE', label: 'ACTIVE' },
                      { value: 'COMPLETED', label: 'COMPLETED' },
                      { value: 'ARCHIVED', label: 'ARCHIVED' },
                    ]}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                  <Button variant="outline" onClick={() => setEditOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            )}
          </Modal>

          <Modal
            open={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            title="Hold to Delete Trip"
            footer={
              <>
                <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
                  Cancel
                </Button>
                <HoldToConfirmButton
                  onConfirm={handleDeleteTrip}
                  disabled={deleting}
                  holdingLabel="Hold to Archive..."
                >
                  Hold to Archive Trip
                </HoldToConfirmButton>
              </>
            }
          >
            <p style={{ color: 'var(--color-text)', lineHeight: 1.6 }}>
              Press and hold to confirm archiving <strong>"{trip.trip_name}"</strong>.
            </p>
          </Modal>
        </div>
      )}
    </SkeletonHandoff>
  );
}
