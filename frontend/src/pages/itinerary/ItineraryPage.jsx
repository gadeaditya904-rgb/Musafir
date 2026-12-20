import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Plus,
  Clock,
  MapPin,
  Edit3,
  Trash2,
  History,
  CloudSnow,
  CheckCircle2,
  AlertTriangle,
  CalendarPlus,
  ArrowUp,
  ArrowDown,
  Sunrise,
  Sun,
  Moon,
  Sparkles,
  Navigation,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { tripService } from '../../services/trips/tripService';
import { itineraryService } from '../../services/trips/itineraryService';
import { destinationService } from '../../services/destinations/destinationService';
import { aiService } from '../../services/ai/aiService';
import {
  TabPillGlide,
  SkeletonHandoff,
  ProgressActionButton,
  MagneticButton,
} from '../../components/animations';
import { TripSubNav } from '../../components/navigation/TripSubNav';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge, StatusBadge } from '../../components/common/Badge';
import { Input, Select, Textarea } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatDate, formatDateTime, formatMoney } from '../../utils/formatters';
import { validateActivityForm } from '../../utils/validators';

const EMPTY_ACT = {
  activity_name: '',
  description: '',
  start_time: '10:00',
  end_time: '12:00',
  estimated_cost: 0,
  location_name: '',
  weather_suitable: true,
  suitability_reason: '',
  status: 'PLANNED',
};

function getPeriodKey(startTime = '10:00') {
  const hour = Number(String(startTime).split(':')[0] || 10);
  if (hour < 12) return 'MORNING';
  if (hour < 17) return 'AFTERNOON';
  return 'EVENING';
}

function estimateTravelMinutes(prevAct, currAct) {
  if (!prevAct || !currAct) return null;
  if (prevAct.latitude && currAct.latitude && prevAct.longitude && currAct.longitude) {
    const dLat = (currAct.latitude - prevAct.latitude) * 111;
    const dLon = (currAct.longitude - prevAct.longitude) * 95;
    const km = Math.sqrt(dLat * dLat + dLon * dLon);
    return Math.max(8, Math.round(km * 3.2));
  }
  return prevAct.location_name === currAct.location_name ? 5 : 20;
}

export function ItineraryPage() {
  const { tripId } = useParams();
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [attractions, setAttractions] = useState([]);
  const [days, setDays] = useState([]);
  const [activities, setActivities] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedDay, setSelectedDay] = useState(1);
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Activity modal
  const [actModalOpen, setActModalOpen] = useState(false);
  const [editingAct, setEditingAct] = useState(null);
  const [actForm, setActForm] = useState(EMPTY_ACT);
  const [actErrors, setActErrors] = useState({});

  // Add Day modal
  const [dayModalOpen, setDayModalOpen] = useState(false);
  const [dayForm, setDayForm] = useState({
    day_number: 1,
    travel_date: '',
    title: '',
    description: '',
  });
  const [savingDay, setSavingDay] = useState(false);

  const [deleteAct, setDeleteAct] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const loadItinerary = async () => {
    setLoading(true);
    setError('');
    try {
      const [t, itin] = await Promise.all([
        tripService.getTrip(tripId),
        itineraryService.getItinerary(tripId),
      ]);
      if (!t) throw new Error('Trip not found.');
      setTrip(t);
      setDays(itin.itinerary_days);
      setActivities(itin.activities);
      setHistory(itin.history);

      if (t.destination_id) {
        const attrs = await destinationService.listAttractionsForDestination(t.destination_id);
        setAttractions(attrs);
      }

      if (itin.itinerary_days.length > 0) {
        setSelectedDay((prev) =>
          itin.itinerary_days.some((d) => d.day_number === prev)
            ? prev
            : itin.itinerary_days[0].day_number
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItinerary();
  }, [tripId]);

  const activeDay = days.find((d) => d.day_number === selectedDay) || days[0];
  const dayActivities = activities.filter(
    (a) => a.day_number === (activeDay?.day_number || selectedDay)
  );
  const dayHistory = history.filter(
    (h) => h.day_number === (activeDay?.day_number || selectedDay)
  );

  const openAddDay = () => {
    const nextNum =
      days.length > 0 ? Math.max(...days.map((d) => d.day_number)) + 1 : 1;
    setDayForm({
      day_number: nextNum,
      travel_date: trip?.start_date || '2026-12-26',
      title: `Day ${nextNum} Winter Exploration`,
      description: '',
    });
    setDayModalOpen(true);
  };

  const handleCreateDay = async (e) => {
    e.preventDefault();
    if (!dayForm.title.trim() || !dayForm.travel_date) {
      showToast('Day title and travel date are required.', 'warning');
      return;
    }
    setSavingDay(true);
    try {
      const created = await itineraryService.createItineraryDay({
        trip_id: tripId,
        day_number: dayForm.day_number,
        travel_date: dayForm.travel_date,
        title: dayForm.title,
        description: dayForm.description,
        currency: trip?.currency || 'INR',
        actor_user_id: profile?.user_id,
      });
      await loadItinerary();
      setSelectedDay(created.day_number);
      setDayModalOpen(false);
      showToast(`Day ${created.day_number} added to itinerary.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingDay(false);
    }
  };

  const handleGenerateMockItinerary = async () => {
    try {
      const aiRes = await aiService.generateItinerary({
        starting_city: trip?.starting_city || 'Mumbai',
        destination: trip?.destination_name || 'Manali',
        start_date: trip?.start_date || '2026-12-26',
        end_date: trip?.end_date || '2026-12-28',
        travellers: Number(trip?.travellers || 2),
        total_budget: Number(trip?.total_budget || 25000),
        currency: trip?.currency || 'INR',
        interests: trip?.interests || ['snowfall', 'sightseeing'],
      });
      const aiDays = aiRes?.days || [];
      const existingNums = new Set(days.map((d) => d.day_number));
      const createdNums = [];
      for (const d of aiDays) {
        if (existingNums.has(d.day_number)) continue;
        const createdDay = await itineraryService.createItineraryDay({
          trip_id: tripId,
          day_number: d.day_number,
          travel_date: d.travel_date || trip?.start_date || '2026-12-26',
          title: d.title || `Day ${d.day_number}`,
          description: d.description || aiRes.trip_overview || '',
          currency: trip?.currency || 'INR',
          actor_user_id: profile?.user_id,
        });
        createdNums.push(createdDay.day_number);
        for (const act of d.activities || []) {
          await itineraryService.addActivity({
            trip_id: tripId,
            day_number: createdDay.day_number,
            activity_name: act.title,
            description: act.description || '',
            start_time: act.start_time || '09:30',
            end_time: act.end_time || '12:00',
            estimated_cost: Number(act.estimated_cost || 0),
            currency: trip?.currency || 'INR',
            location_name: act.location || trip?.destination_name || '',
            weather_suitable: act.weather_suitability !== 'Not Recommended',
            actor_user_id: profile?.user_id,
          });
        }
      }
      await loadItinerary();
      if (createdNums.length > 0) setSelectedDay(createdNums[0]);
      showToast(`AI generated ${createdNums.length || aiDays.length} itinerary day(s)!`, 'success');
      return;
    } catch (err) {
      showToast(`AI generation unavailable (${err.message}). Using local attraction fallback.`, 'warning');
    }

    const nextNum = days.length > 0 ? Math.max(...days.map((d) => d.day_number)) + 1 : 1;
    const createdDay = await itineraryService.createItineraryDay({
      trip_id: tripId,
      day_number: nextNum,
      travel_date: trip?.start_date || '2026-12-26',
      title: `Day ${nextNum} Curated Attractions Plan`,
      description: 'Auto-populated from destination attractions (mock generator).',
      currency: trip?.currency || 'INR',
      actor_user_id: profile?.user_id,
    });

    const slots = [
      { start_time: '09:30', end_time: '12:00' },
      { start_time: '14:00', end_time: '16:30' },
      { start_time: '18:00', end_time: '20:00' },
    ];
    for (let i = 0; i < Math.min(3, attractions.length); i += 1) {
      const attr = attractions[i];
      await itineraryService.addActivity({
        trip_id: tripId,
        day_number: createdDay.day_number,
        activity_name: attr.attraction_name,
        description: attr.seasonal_availability?.notes || `Explore ${attr.attraction_name}`,
        start_time: slots[i].start_time,
        end_time: slots[i].end_time,
        estimated_cost: attr.estimated_cost || 0,
        currency: trip?.currency || 'INR',
        location_name: attr.attraction_name,
        weather_suitable: true,
        attraction_id: attr.attraction_id,
        actor_user_id: profile?.user_id,
      });
    }
    await loadItinerary();
    setSelectedDay(createdDay.day_number);
    showToast(`Generated Day ${createdDay.day_number} from destination attractions (Mock).`, 'success');
  };

  const openAddActivity = () => {
    setEditingAct(null);
    setActForm({ ...EMPTY_ACT });
    setActErrors({});
    setActModalOpen(true);
  };

  const openEditActivity = (act) => {
    setEditingAct(act);
    setActForm({
      activity_name: act.activity_name || '',
      description: act.description || '',
      start_time: act.start_time || '10:00',
      end_time: act.end_time || '12:00',
      estimated_cost: act.estimated_cost ?? 0,
      location_name: act.location_name || '',
      weather_suitable: act.weather_suitable !== false,
      suitability_reason: act.suitability_reason || '',
      status: act.status || 'PLANNED',
    });
    setActErrors({});
    setActModalOpen(true);
  };

  const handleSaveActivity = async () => {
    const errs = validateActivityForm(actForm);
    setActErrors(errs);
    if (Object.keys(errs).length > 0) {
      throw new Error('Validation failed');
    }

    if (editingAct) {
      await itineraryService.updateActivity(
        tripId,
        editingAct.activity_id,
        actForm,
        profile?.user_id
      );
      showToast('Activity updated.', 'success');
    } else {
      await itineraryService.addActivity({
        trip_id: tripId,
        day_number: activeDay.day_number,
        ...actForm,
        currency: trip?.currency || 'INR',
        actor_user_id: profile?.user_id,
      });
      showToast('Activity added to timeline.', 'success');
    }
    setActModalOpen(false);
    await loadItinerary();
  };

  const handleMoveActivity = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= dayActivities.length) return;
    try {
      await itineraryService.swapActivityOrder(
        tripId,
        dayActivities[index].activity_id,
        dayActivities[targetIdx].activity_id,
        profile?.user_id
      );
      showToast('Activity order rearranged.', 'success');
      await loadItinerary();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteActivity = async () => {
    if (!deleteAct) return;
    try {
      await itineraryService.deleteActivity(tripId, deleteAct.activity_id);
      setDeleteAct(null);
      showToast('Activity deleted from itinerary.', 'info');
      await loadItinerary();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (error) return <ErrorState message={error} onRetry={loadItinerary} />;

  const periods = [
    { key: 'MORNING', label: 'Morning', icon: Sunrise },
    { key: 'AFTERNOON', label: 'Afternoon', icon: Sun },
    { key: 'EVENING', label: 'Evening', icon: Moon },
  ];

  const activePeriods =
    periodFilter === 'ALL'
      ? periods
      : periods.filter((p) => p.key === periodFilter);

  return (
    <SkeletonHandoff loading={loading} skeletonCount={2}>
      <div>
        <TripSubNav tripId={tripId} />

        <div className="page-header">
          <div>
            <h1 className="page-title">{trip?.trip_name} — Interactive Itinerary</h1>
            <p className="page-subtitle">
              Morning, afternoon & evening sections with activity reordering, transit estimates, and version history.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
              <History size={15} /> History ({history.length})
            </Button>
            <ProgressActionButton
              variant="secondary"
              size="sm"
              onAction={handleGenerateMockItinerary}
              loadingLabel="Generating..."
              successLabel="Day Added!"
            >
              <Sparkles size={15} /> Generate Itinerary
            </ProgressActionButton>
            <Button variant="outline" size="sm" onClick={openAddDay}>
              <CalendarPlus size={15} /> Add Blank Day
            </Button>
            {activeDay && (
              <MagneticButton variant="primary" size="sm" onClick={openAddActivity}>
                <Plus size={15} /> Add Activity
              </MagneticButton>
            )}
          </div>
        </div>

        {days.length === 0 ? (
          <EmptyState
            title="No itinerary days created yet"
            description="Generate an attraction-based day or add a blank day to start planning."
            action={
              <Button onClick={openAddDay}>
                <CalendarPlus size={16} /> Create Day 1
              </Button>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Day Pill Glide Selector & Period Filter */}
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <TabPillGlide
                layoutGroupId={`itin-days-${tripId}`}
                activeValue={activeDay?.day_number}
                onChange={setSelectedDay}
                tabs={days.map((d) => ({
                  value: d.day_number,
                  label: `Day ${d.day_number} (${formatDate(d.travel_date)})`,
                }))}
              />

              <TabPillGlide
                layoutGroupId={`itin-period-${tripId}`}
                activeValue={periodFilter}
                onChange={setPeriodFilter}
                tabs={[
                  { value: 'ALL', label: 'Full Day' },
                  { value: 'MORNING', label: 'Morning', icon: Sunrise },
                  { value: 'AFTERNOON', label: 'Afternoon', icon: Sun },
                  { value: 'EVENING', label: 'Evening', icon: Moon },
                ]}
              />
            </div>

            {/* Active Day Header Card */}
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <Badge variant="navy">Day {activeDay.day_number}</Badge>
                    <Badge variant="gold">Version {activeDay.version}</Badge>
                    <Badge variant="glacier">{activeDay.change_reason}</Badge>
                  </div>
                  <h2 style={{ fontSize: '1.28rem' }}>{activeDay.title}</h2>
                  {activeDay.description && (
                    <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
                      {activeDay.description}
                    </p>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                    Daily Cost Summary
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-heading)' }}>
                    {formatMoney(activeDay.total_day_cost, activeDay.currency)}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-light)' }}>
                    Generated by {activeDay.generated_by}
                  </div>
                </div>
              </div>
              {dayHistory.length > 0 && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '9px 12px',
                    borderRadius: 8,
                    background: 'var(--color-accent-soft)',
                    fontSize: '0.83rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span>
                    {dayHistory.length} previous version(s) archived in <code>ITINERARY_HISTORY</code>.
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setHistoryOpen(true)}>
                    Inspect Diff
                  </Button>
                </div>
              )}
            </Card>

            {/* Morning / Afternoon / Evening Sections */}
            {dayActivities.length === 0 ? (
              <EmptyState
                title="No activities scheduled for this day"
                description="Add an activity with start/end times, location, and estimated cost."
                action={
                  <Button onClick={openAddActivity}>
                    <Plus size={15} /> Add First Activity
                  </Button>
                }
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {activePeriods.map((period) => {
                  const PIcon = period.icon;
                  const sectionActs = dayActivities.filter(
                    (a) => getPeriodKey(a.start_time) === period.key
                  );
                  if (sectionActs.length === 0) return null;

                  return (
                    <div key={period.key} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
                        <PIcon size={17} color="var(--color-secondary-dark)" />
                        <h3 style={{ fontSize: '1rem', color: 'var(--color-heading)' }}>
                          {period.label}
                        </h3>
                      </div>

                      {sectionActs.map((act) => {
                        const globalIdx = dayActivities.findIndex(
                          (item) => item.activity_id === act.activity_id
                        );
                        const prevAct = globalIdx > 0 ? dayActivities[globalIdx - 1] : null;
                        const transitMins = estimateTravelMinutes(prevAct, act);
                        const isReplaced = act.status === 'REPLACED';

                        return (
                          <div key={act.activity_id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {transitMins !== null && (
                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  fontSize: '0.77rem',
                                  color: 'var(--color-text-muted)',
                                  paddingLeft: 14,
                                }}
                              >
                                <Navigation size={12} color="var(--color-secondary-dark)" />
                                Estimated travel time from previous stop: ~{transitMins} min
                              </div>
                            )}

                            <Card
                              style={{
                                borderLeft: `4px solid ${
                                  isReplaced
                                    ? '#D97706'
                                    : act.weather_suitable
                                    ? '#15803D'
                                    : '#DC2626'
                                }`,
                                opacity: isReplaced ? 0.72 : 1,
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                                <div style={{ flex: 1, minWidth: 220 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                                    <span
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 5,
                                        fontSize: '0.82rem',
                                        fontWeight: 700,
                                        color: 'var(--color-heading)',
                                        background: 'var(--color-secondary-soft)',
                                        padding: '3px 9px',
                                        borderRadius: 6,
                                      }}
                                    >
                                      <Clock size={13} />
                                      {act.start_time} – {act.end_time}
                                    </span>
                                    <StatusBadge status={act.status} />
                                    {act.weather_suitable ? (
                                      <Badge variant="success">
                                        <CheckCircle2 size={12} /> Weather Suitable
                                      </Badge>
                                    ) : (
                                      <Badge variant="danger">
                                        <AlertTriangle size={12} /> Weather Risk
                                      </Badge>
                                    )}
                                  </div>

                                  <h4
                                    style={{
                                      fontSize: '1.06rem',
                                      textDecoration: isReplaced ? 'line-through' : 'none',
                                    }}
                                  >
                                    {act.activity_name}
                                  </h4>

                                  {act.description && (
                                    <p style={{ fontSize: '0.87rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                                      {act.description}
                                    </p>
                                  )}

                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      fontSize: '0.82rem',
                                      color: 'var(--color-text-muted)',
                                      marginTop: 8,
                                    }}
                                  >
                                    <MapPin size={14} />
                                    <span>{act.location_name}</span>
                                  </div>

                                  {act.suitability_reason && (
                                    <div
                                      style={{
                                        marginTop: 8,
                                        padding: '7px 10px',
                                        borderRadius: 8,
                                        background: act.weather_suitable
                                          ? 'var(--color-success-soft)'
                                          : 'var(--color-danger-soft)',
                                        color: act.weather_suitable
                                          ? 'var(--color-success)'
                                          : 'var(--color-danger)',
                                        fontSize: '0.8rem',
                                      }}
                                    >
                                      <strong>Suitability Note:</strong> {act.suitability_reason}
                                    </div>
                                  )}
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
                                  <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--color-heading)' }}>
                                    {formatMoney(act.estimated_cost, act.currency)}
                                  </div>
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={globalIdx === 0}
                                      aria-label={`Move ${act.activity_name} earlier`}
                                      onClick={() => handleMoveActivity(globalIdx, -1)}
                                    >
                                      <ArrowUp size={13} />
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={globalIdx === dayActivities.length - 1}
                                      aria-label={`Move ${act.activity_name} later`}
                                      onClick={() => handleMoveActivity(globalIdx, 1)}
                                    >
                                      <ArrowDown size={13} />
                                    </Button>
                                    {!act.weather_suitable && !isReplaced && (
                                      <Link to={`/trips/${tripId}/weather`}>
                                        <Button variant="secondary" size="sm">
                                          <CloudSnow size={14} /> Review
                                        </Button>
                                      </Link>
                                    )}
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      aria-label={`Edit ${act.activity_name}`}
                                      onClick={() => openEditActivity(act)}
                                    >
                                      <Edit3 size={14} />
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      aria-label={`Delete ${act.activity_name}`}
                                      onClick={() => setDeleteAct(act)}
                                    >
                                      <Trash2 size={14} color="var(--color-danger)" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </Card>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Add/Edit Activity Modal */}
        <Modal
          open={actModalOpen}
          onClose={() => setActModalOpen(false)}
          title={editingAct ? 'Edit Activity' : `Add Activity — Day ${activeDay?.day_number}`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {attractions.length > 0 && !editingAct && (
              <Select
                label="Quick-Fill from Destination Attractions"
                defaultValue=""
                onChange={(e) => {
                  const found = attractions.find((a) => a.attraction_id === e.target.value);
                  if (found) {
                    setActForm((p) => ({
                      ...p,
                      activity_name: found.attraction_name,
                      location_name: found.attraction_name,
                      estimated_cost: found.estimated_cost || 0,
                      description: found.seasonal_availability?.notes || '',
                    }));
                  }
                }}
              >
                <option value="">Choose an attraction (optional)...</option>
                {attractions.map((a) => (
                  <option key={a.attraction_id} value={a.attraction_id}>
                    {a.attraction_name} ({a.category})
                  </option>
                ))}
              </Select>
            )}

            <Input
              label="Activity Name"
              required
              value={actForm.activity_name}
              onChange={(e) => setActForm((p) => ({ ...p, activity_name: e.target.value }))}
              error={actErrors.activity_name}
            />
            <Textarea
              label="Description"
              value={actForm.description}
              onChange={(e) => setActForm((p) => ({ ...p, description: e.target.value }))}
            />
            <div className="form-grid-2">
              <Input
                label="Start Time"
                type="time"
                required
                value={actForm.start_time}
                onChange={(e) => setActForm((p) => ({ ...p, start_time: e.target.value }))}
                error={actErrors.start_time}
              />
              <Input
                label="End Time"
                type="time"
                required
                value={actForm.end_time}
                onChange={(e) => setActForm((p) => ({ ...p, end_time: e.target.value }))}
                error={actErrors.end_time}
              />
            </div>
            <div className="form-grid-2">
              <Input
                label="Location Name"
                required
                value={actForm.location_name}
                onChange={(e) => setActForm((p) => ({ ...p, location_name: e.target.value }))}
                error={actErrors.location_name}
              />
              <Input
                label={`Estimated Cost (${trip?.currency || 'INR'})`}
                type="number"
                min={0}
                value={actForm.estimated_cost}
                onChange={(e) => setActForm((p) => ({ ...p, estimated_cost: e.target.value }))}
                error={actErrors.estimated_cost}
              />
            </div>
            <div className="form-grid-2">
              <Select
                label="Status"
                value={actForm.status}
                onChange={(e) => setActForm((p) => ({ ...p, status: e.target.value }))}
                options={[
                  { value: 'PLANNED', label: 'PLANNED' },
                  { value: 'CONFIRMED', label: 'CONFIRMED' },
                  { value: 'COMPLETED', label: 'COMPLETED' },
                  { value: 'CANCELLED', label: 'CANCELLED' },
                ]}
              />
              <Select
                label="Weather Suitable"
                value={String(actForm.weather_suitable)}
                onChange={(e) =>
                  setActForm((p) => ({ ...p, weather_suitable: e.target.value === 'true' }))
                }
                options={[
                  { value: 'true', label: 'Yes — Weather Suitable' },
                  { value: 'false', label: 'No — Weather Risk' },
                ]}
              />
            </div>
            <Input
              label="Suitability Reason"
              value={actForm.suitability_reason}
              onChange={(e) =>
                setActForm((p) => ({ ...p, suitability_reason: e.target.value }))
              }
              placeholder="Optional weather suitability rationale"
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <Button variant="outline" onClick={() => setActModalOpen(false)}>
                Cancel
              </Button>
              <ProgressActionButton
                onAction={handleSaveActivity}
                loadingLabel="Saving Itinerary..."
                successLabel="Saved!"
                errorLabel="Check Fields"
              >
                {editingAct ? 'Save Activity' : 'Save to Itinerary'}
              </ProgressActionButton>
            </div>
          </div>
        </Modal>

        {/* Add Day Modal */}
        <Modal
          open={dayModalOpen}
          onClose={() => setDayModalOpen(false)}
          title="Add Itinerary Day"
        >
          <form onSubmit={handleCreateDay} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid-2">
              <Input
                label="Day Number"
                type="number"
                min={1}
                max={60}
                required
                value={dayForm.day_number}
                onChange={(e) => setDayForm((p) => ({ ...p, day_number: e.target.value }))}
              />
              <Input
                label="Travel Date"
                type="date"
                required
                value={dayForm.travel_date}
                onChange={(e) => setDayForm((p) => ({ ...p, travel_date: e.target.value }))}
              />
            </div>
            <Input
              label="Day Title"
              required
              value={dayForm.title}
              onChange={(e) => setDayForm((p) => ({ ...p, title: e.target.value }))}
            />
            <Textarea
              label="Description"
              value={dayForm.description}
              onChange={(e) => setDayForm((p) => ({ ...p, description: e.target.value }))}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Button variant="outline" onClick={() => setDayModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingDay}>
                {savingDay ? 'Creating...' : 'Create Day'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* History Modal */}
        <Modal
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          title="Itinerary Version History (ITINERARY_HISTORY)"
          size="lg"
        >
          {history.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)' }}>
              No previous itinerary versions archived yet. Weather-based revisions automatically
              preserve prior versions here.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {history.map((h) => (
                <div
                  key={h.SK}
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Badge variant="navy">Day {h.day_number}</Badge>
                      <Badge variant="muted">Version {h.version}</Badge>
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      Superseded: {formatDateTime(h.superseded_at)}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--color-heading)' }}>{h.title}</div>
                  {h.description && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                      {h.description}
                    </div>
                  )}
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, marginTop: 6 }}>
                    Previous Day Cost: {formatMoney(h.total_day_cost, h.currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteAct)}
          onClose={() => setDeleteAct(null)}
          onConfirm={handleDeleteActivity}
          danger
          title="Delete Activity"
          message={`Remove "${deleteAct?.activity_name}" from Day ${deleteAct?.day_number}?`}
          confirmLabel="Delete Activity"
        />
      </div>
    </SkeletonHandoff>
  );
}
