import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Calendar,
  Users,
  Trash2,
  ArrowRight,
  Luggage,
  MoreVertical,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tripService } from '../../services/trips/tripService';
import { destinationService } from '../../services/destinations/destinationService';
import {
  ExpandableSearch,
  TabPillGlide,
  SkeletonHandoff,
  HoldToConfirmButton,
  OriginMenu,
  MagneticButton,
} from '../../components/animations';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Input';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SafeImage } from '../../components/common/SafeImage';
import { getDestinationMedia } from '../../data/presentation/destinationMedia';
import { daysBetween, formatDate, formatMoney } from '../../utils/formatters';

export function MyTripsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [trips, setTrips] = useState([]);
  const [destMap, setDestMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('start_desc');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTrips = async () => {
    if (!profile?.user_id) return;
    setLoading(true);
    setError('');
    try {
      const [userTrips, allDests] = await Promise.all([
        tripService.listUserTrips(profile.user_id),
        destinationService.listDestinations(),
      ]);
      setTrips(userTrips);
      setDestMap(Object.fromEntries(allDests.map((d) => [d.destination_id, d])));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, [profile?.user_id]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await tripService.deleteTrip(deleteTarget.trip_id, {
        actor_user_id: profile.user_id,
      });
      setTrips((prev) => prev.filter((t) => t.trip_id !== deleteTarget.trip_id));
      showToast(`Archived "${deleteTarget.trip_name || deleteTarget.trip_id}".`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const visibleTrips = trips
    .filter((t) => {
      if (statusFilter !== 'ALL' && t.trip_status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const destName = destMap[t.destination_id]?.destination_name || '';
        return (
          (t.trip_name || '').toLowerCase().includes(q) ||
          t.starting_city.toLowerCase().includes(q) ||
          destName.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'start_asc') return a.start_date.localeCompare(b.start_date);
      if (sortBy === 'budget_desc') return Number(b.total_budget) - Number(a.total_budget);
      return b.start_date.localeCompare(a.start_date);
    });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">My Winter Trips</h1>
          <p className="page-subtitle">
            Plan, organize, and track all your upcoming winter journeys in one place.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <ExpandableSearch
            value={search}
            onChange={setSearch}
            placeholder="Search trip, city, destination..."
            expandedWidth={260}
            ariaLabel="Search trips"
          />
          <Link to="/trips/create">
            <MagneticButton variant="primary" size="sm">
              <PlusCircle size={16} /> Create New Trip
            </MagneticButton>
          </Link>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <TabPillGlide
          layoutGroupId="trips-status-tabs"
          activeValue={statusFilter}
          onChange={setStatusFilter}
          tabs={[
            { value: 'ALL', label: 'All Trips', count: trips.length },
            { value: 'ACTIVE', label: 'Active' },
            { value: 'PLANNED', label: 'Planned' },
            { value: 'COMPLETED', label: 'Completed' },
          ]}
        />

        <div style={{ minWidth: 200 }}>
          <Select
            aria-label="Sort trips"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            options={[
              { value: 'start_desc', label: 'Sort: Newest Start Date' },
              { value: 'start_asc', label: 'Sort: Earliest Start Date' },
              { value: 'budget_desc', label: 'Sort: Highest Budget' },
            ]}
          />
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadTrips} />
      ) : (
        <SkeletonHandoff loading={loading} skeletonCount={3}>
          {visibleTrips.length === 0 ? (
            <EmptyState
              icon={Luggage}
              title="No trips found"
              description="Create your first winter journey or adjust your status filter."
              action={
                <Link to="/trips/create">
                  <Button>
                    <PlusCircle size={16} /> Create Trip
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="grid-cards-3">
              {visibleTrips.map((trip) => {
                const dest = destMap[trip.destination_id];
                const media = getDestinationMedia(trip.destination_id);
                const nights = daysBetween(trip.start_date, trip.end_date);
                return (
                  <Card
                    key={trip.trip_id}
                    interactive
                    style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                  >
                    <div style={{ position: 'relative' }}>
                      <SafeImage
                        src={media.imageUrl}
                        alt={dest?.destination_name || trip.destination_id}
                        label={dest?.destination_name || trip.destination_id}
                        height={160}
                      />
                      <div style={{ position: 'absolute', top: 12, right: 12 }}>
                        <StatusBadge status={trip.trip_status} />
                      </div>
                    </div>

                    <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <h2 style={{ fontSize: '1.08rem' }}>
                          {trip.trip_name || `${dest?.destination_name || 'Winter'} Trip`}
                        </h2>
                        <OriginMenu
                          align="right"
                          width={185}
                          trigger={
                            <Button variant="ghost" size="sm" aria-label="Trip options">
                              <MoreVertical size={15} />
                            </Button>
                          }
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <Link to={`/trips/${trip.trip_id}/itinerary`} data-menu-close className="wt-btn wt-btn-ghost wt-btn-sm" style={{ justifyContent: 'flex-start' }}>
                              Itinerary Planner
                            </Link>
                            <Link to={`/trips/${trip.trip_id}/weather`} data-menu-close className="wt-btn wt-btn-ghost wt-btn-sm" style={{ justifyContent: 'flex-start' }}>
                              Weather & Alerts
                            </Link>
                            <Link to={`/trips/${trip.trip_id}/budget`} data-menu-close className="wt-btn wt-btn-ghost wt-btn-sm" style={{ justifyContent: 'flex-start' }}>
                              Budget Chart
                            </Link>
                            <Link to={`/trips/${trip.trip_id}/packing`} data-menu-close className="wt-btn wt-btn-ghost wt-btn-sm" style={{ justifyContent: 'flex-start' }}>
                              Packing Checklist
                            </Link>
                          </div>
                        </OriginMenu>
                      </div>

                      <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                        {trip.starting_city} →{' '}
                        <strong>{dest?.destination_name || trip.destination_id}</strong>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.8rem', color: 'var(--color-text)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Calendar size={14} color="var(--color-secondary-dark)" />
                          {formatDate(trip.start_date)} ({nights}d)
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Users size={14} color="var(--color-secondary-dark)" />
                          {trip.travellers}
                        </span>
                      </div>

                      <div style={{ fontWeight: 700, color: 'var(--color-heading)', fontSize: '0.95rem' }}>
                        Budget: {formatMoney(trip.total_budget, trip.currency)}
                      </div>

                      {trip.interests?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {trip.interests.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="glacier">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', gap: 8 }}>
                        <Link to={`/trips/${trip.trip_id}`} style={{ flex: 1 }}>
                          <Button variant="primary" size="sm" style={{ width: '100%' }}>
                            Open Workspace <ArrowRight size={14} />
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Delete ${trip.trip_name}`}
                          onClick={() => setDeleteTarget(trip)}
                        >
                          <Trash2 size={14} color="var(--color-danger)" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </SkeletonHandoff>
      )}

      {/* Hold-to-Confirm Delete Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hold to Archive & Delete Trip"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <HoldToConfirmButton
              onConfirm={handleConfirmDelete}
              disabled={deleting}
              holdingLabel="Hold to Archive..."
            >
              Hold to Delete Trip
            </HoldToConfirmButton>
          </>
        }
      >
        <p style={{ color: 'var(--color-text)', lineHeight: 1.6 }}>
          Press and hold the delete button to confirm archiving{' '}
          <strong>"{deleteTarget?.trip_name || deleteTarget?.trip_id}"</strong>. Releasing early
          cancels the action and sets <code>deleted_at</code> &{' '}
          <code>trip_status = ARCHIVED</code> only once completed.
        </p>
      </Modal>
    </div>
  );
}
