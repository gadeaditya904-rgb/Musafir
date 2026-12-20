import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { PlusCircle, ArrowLeft, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import { destinationService } from '../../services/destinations/destinationService';
import { tripService } from '../../services/trips/tripService';
import { DestinationBackdrop } from '../../components/destinations/DestinationBackdrop';
import { ProgressActionButton } from '../../components/animations';
import { Card } from '../../components/common/Card';
import { Input, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { getDestinationMedia } from '../../data/presentation/destinationMedia';
import { validateTripForm } from '../../utils/validators';

const INTEREST_OPTIONS = [
  'snow',
  'skiing',
  'adventure',
  'scenic',
  'aurora',
  'culture',
  'cafes',
  'trekking',
  'luxury',
  'heritage',
];

export function CreateTripPage() {
  const [searchParams] = useSearchParams();
  const presetDest = searchParams.get('destinationId') || '';
  const { profile } = useAuth();
  const { showToast } = useToast();
  const { setSceneId } = useDynamicBackground();
  const navigate = useNavigate();

  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState({
    trip_name: '',
    starting_city: '',
    destination_id: presetDest,
    start_date: '2026-12-26',
    end_date: '2026-12-30',
    travellers: 2,
    total_budget: 35000,
    currency: profile?.preferred_currency || 'INR',
    interests: ['snow', 'scenic'],
    trip_status: 'PLANNED',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    destinationService.listDestinations().then((list) => {
      setDestinations(list);
      if (!presetDest && list.length > 0) {
        setForm((prev) => ({
          ...prev,
          destination_id: prev.destination_id || list[0].destination_id,
        }));
      }
    });
  }, [presetDest]);

  useEffect(() => {
    if (form.destination_id) setSceneId(form.destination_id);
  }, [form.destination_id, setSceneId]);

  const toggleInterest = (tag) => {
    setForm((prev) => {
      const exists = prev.interests.includes(tag);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((t) => t !== tag)
          : [...prev.interests, tag],
      };
    });
  };

  const handleGenerateTrip = async () => {
    const nextErrors = validateTripForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      throw new Error('Validation failed');
    }

    try {
      const created = await tripService.createTrip({
        ...form,
        user_id: profile.user_id,
      });
      showToast(`Trip "${created.trip_name}" created successfully!`, 'success');
      setTimeout(() => navigate(`/trips/${created.trip_id}`), 450);
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  const selectedDest = destinations.find((d) => d.destination_id === form.destination_id);
  const selectedMedia = getDestinationMedia(form.destination_id);

  return (
    <div className="anim-fade-up" style={{ maxWidth: 880, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <Link to="/trips">
          <Button variant="ghost" size="sm">
            <ArrowLeft size={16} /> Back to My Trips
          </Button>
        </Link>
      </div>

      {/* Dynamic Destination Preview Banner */}
      <DestinationBackdrop
        destinationId={form.destination_id || 'dst_in_manali'}
        label={selectedDest?.destination_name || 'Selected Destination'}
        height={190}
      >
        <div
          style={{
            padding: '26px 28px',
            minHeight: 190,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FDE68A', fontSize: '0.8rem', fontWeight: 700 }}>
            <MapPin size={14} />
            {selectedDest ? `${selectedDest.state_region}, ${selectedDest.country}` : 'Select a destination below'}
          </div>
          <h1 style={{ color: '#FFFFFF', fontSize: '1.7rem', marginTop: 4 }}>
            Plan Trip{selectedDest ? ` to ${selectedDest.destination_name}` : ''}
          </h1>
          <p style={{ color: '#DCEBFA', fontSize: '0.88rem', marginTop: 4 }}>
            {selectedMedia.tagline}
          </p>
        </div>
      </DestinationBackdrop>

      <Card>
        <form
          onSubmit={(e) => e.preventDefault()}
          style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
        >
          <Input
            label="Trip Name (trip_name)"
            name="trip_name"
            required
            value={form.trip_name}
            onChange={(e) => setForm((p) => ({ ...p, trip_name: e.target.value }))}
            error={errors.trip_name}
            placeholder="e.g. Jaipur Pink City Winter Escape"
          />

          <div className="form-grid-2">
            <Input
              label="Starting City (starting_city)"
              name="starting_city"
              required
              value={form.starting_city}
              onChange={(e) => setForm((p) => ({ ...p, starting_city: e.target.value }))}
              error={errors.starting_city}
              placeholder="e.g. Delhi"
            />
            <Select
              label="Destination (destination_id)"
              name="destination_id"
              required
              value={form.destination_id}
              onChange={(e) => setForm((p) => ({ ...p, destination_id: e.target.value }))}
              error={errors.destination_id}
            >
              <option value="">Select destination...</option>
              {destinations.map((d) => (
                <option key={d.destination_id} value={d.destination_id}>
                  {d.destination_name} ({d.state_region}, {d.country})
                </option>
              ))}
            </Select>
          </div>

          <div className="form-grid-2">
            <Input
              label="Start Date (start_date)"
              name="start_date"
              type="date"
              required
              value={form.start_date}
              onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
              error={errors.start_date}
            />
            <Input
              label="End Date (end_date)"
              name="end_date"
              type="date"
              required
              value={form.end_date}
              onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
              error={errors.end_date}
            />
          </div>

          <div className="form-grid-2">
            <Input
              label="Travellers (travellers)"
              name="travellers"
              type="number"
              min={1}
              max={50}
              required
              value={form.travellers}
              onChange={(e) => setForm((p) => ({ ...p, travellers: e.target.value }))}
              error={errors.travellers}
            />
            <Select
              label="Initial Status (trip_status)"
              name="trip_status"
              value={form.trip_status}
              onChange={(e) => setForm((p) => ({ ...p, trip_status: e.target.value }))}
              options={[
                { value: 'PLANNED', label: 'PLANNED' },
                { value: 'ACTIVE', label: 'ACTIVE' },
              ]}
            />
          </div>

          <div className="form-grid-2">
            <Input
              label="Total Budget (total_budget)"
              name="total_budget"
              type="number"
              min={1}
              required
              value={form.total_budget}
              onChange={(e) => setForm((p) => ({ ...p, total_budget: e.target.value }))}
              error={errors.total_budget}
            />
            <Select
              label="Currency (currency)"
              name="currency"
              required
              value={form.currency}
              onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
              error={errors.currency}
              options={[
                { value: 'INR', label: 'INR (₹)' },
                { value: 'USD', label: 'USD ($)' },
                { value: 'EUR', label: 'EUR (€)' },
                { value: 'CHF', label: 'CHF' },
                { value: 'JPY', label: 'JPY (¥)' },
                { value: 'CAD', label: 'CAD ($)' },
              ]}
            />
          </div>

          <div>
            <div className="wt-field-label" style={{ marginBottom: 8 }}>
              Interests (interests)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {INTEREST_OPTIONS.map((tag) => {
                const selected = form.interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    style={{
                      padding: '6px 13px',
                      borderRadius: 999,
                      border: selected
                        ? '1px solid var(--color-secondary-dark)'
                        : '1px solid var(--color-border-strong)',
                      background: selected
                        ? 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)'
                        : 'var(--color-surface-subtle)',
                      color: selected ? '#fff' : 'var(--color-text)',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, paddingTop: 6 }}>
            <ProgressActionButton
              size="lg"
              onAction={handleGenerateTrip}
              loadingLabel="Generating Trip..."
              successLabel="Trip Created!"
              errorLabel="Fix Form Errors"
            >
              <PlusCircle size={17} /> Generate Trip
            </ProgressActionButton>
            <Link to="/trips">
              <Button variant="outline" size="lg">
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
