import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Select } from '../../components/common/Input';
import { SquashToggle, ProgressActionButton } from '../../components/animations';

export function PreferencesPage() {
  const { preferences, updatePreferences } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    preferred_climate: 'SNOWY',
    travel_style: 'ADVENTURE',
    budget_category: 'MID_RANGE',
    notification_preferences: {
      email: true,
      sms: false,
      push: true,
      weather_alerts: true,
      trip_reminders: true,
    },
  });

  useEffect(() => {
    if (preferences) {
      setForm({
        preferred_climate: preferences.preferred_climate || 'ANY',
        travel_style: preferences.travel_style || 'COMFORT',
        budget_category: preferences.budget_category || 'MID_RANGE',
        notification_preferences: {
          email: true,
          sms: false,
          push: true,
          weather_alerts: true,
          trip_reminders: true,
          ...(preferences.notification_preferences || {}),
        },
      });
    }
  }, [preferences]);

  const setNotif = (key, val) => {
    setForm((prev) => ({
      ...prev,
      notification_preferences: {
        ...prev.notification_preferences,
        [key]: val,
      },
    }));
  };

  const handleSave = async () => {
    try {
      await updatePreferences(form);
      showToast('Preferences saved successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  return (
    <div className="anim-fade-up" style={{ maxWidth: 780 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Travel Preferences</h1>
          <p className="page-subtitle">
            Customize climate, style, budget tier, and notification toggles.
          </p>
        </div>
      </div>

      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="form-grid-2">
            <Select
              label="Preferred Winter Climate"
              value={form.preferred_climate}
              onChange={(e) =>
                setForm((p) => ({ ...p, preferred_climate: e.target.value }))
              }
              options={[
                { value: 'ANY', label: 'Any Winter Climate' },
                { value: 'SNOWY', label: 'Heavy Snow & Powder' },
                { value: 'SUBZERO', label: 'Sub-Zero Arctic (-10°C & below)' },
                { value: 'MILD_WINTER', label: 'Mild Alpine Frost (0°C to 10°C)' },
              ]}
            />
            <Select
              label="Travel Style"
              value={form.travel_style}
              onChange={(e) => setForm((p) => ({ ...p, travel_style: e.target.value }))}
              options={[
                { value: 'COMFORT', label: 'Comfort & Scenic' },
                { value: 'ADVENTURE', label: 'Skiing & Adventure' },
                { value: 'LUXURY', label: 'Alpine Luxury' },
                { value: 'CULTURAL', label: 'Culture & Festivals' },
              ]}
            />
          </div>

          <Select
            label="Budget Category"
            value={form.budget_category}
            onChange={(e) => setForm((p) => ({ ...p, budget_category: e.target.value }))}
            options={[
              { value: 'BUDGET', label: 'Budget-Conscious' },
              { value: 'MID_RANGE', label: 'Mid-Range Balanced' },
              { value: 'LUXURY', label: 'Premium / Luxury' },
            ]}
          />

          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: 'var(--color-surface-subtle)',
              border: '1px solid var(--glass-border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 700,
                color: 'var(--color-heading)',
                marginBottom: 12,
              }}
            >
              <Bell size={17} />
              Notification Preferences
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              {[
                {
                  key: 'weather_alerts',
                  label: 'Severe Weather & Itinerary Suitability Alerts',
                  desc: 'Flags outdoor activities when wind or snowfall crosses thresholds.',
                },
                {
                  key: 'trip_reminders',
                  label: 'Pre-Departure & Packing Checklist Reminders',
                  desc: 'Reminds you of incomplete winter essentials before departure.',
                },
                { key: 'email', label: 'Email Digests', desc: 'Daily itinerary and budget summaries.' },
                { key: 'push', label: 'Browser / Mobile Push Notifications', desc: 'Instant weather snapshot alerts.' },
                { key: 'sms', label: 'SMS Emergency Travel Alerts', desc: 'Road closure & pass advisories.' },
              ].map((item) => (
                <SquashToggle
                  key={item.key}
                  id={`pref-${item.key}`}
                  label={item.label}
                  description={item.desc}
                  checked={Boolean(form.notification_preferences[item.key])}
                  onChange={(val) => setNotif(item.key, val)}
                />
              ))}
            </div>
          </div>

          <div>
            <ProgressActionButton
              onAction={handleSave}
              loadingLabel="Saving Preferences..."
              successLabel="Preferences Saved"
            >
              Save Preferences
            </ProgressActionButton>
          </div>
        </div>
      </Card>
    </div>
  );
}
