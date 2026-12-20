import { useEffect, useState } from 'react';
import { Save, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Card } from '../../components/common/Card';
import { Input, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/Badge';
import { formatDateTime } from '../../utils/formatters';

export function ProfilePage() {
  const { profile, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    country: 'IN',
    preferred_currency: 'INR',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        country: profile.country || 'IN',
        preferred_currency: profile.preferred_currency || 'INR',
      });
    }
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setError('Full name cannot be empty.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await updateProfile(form);
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="anim-fade-up" style={{ maxWidth: 860 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Profile</h1>
          <p className="page-subtitle">
            Manage your account profile details.
          </p>
        </div>
        {profile && <StatusBadge status={profile.account_status} />}
      </div>

      <div className="grid-cards-2" style={{ gridTemplateColumns: '1.5fr 1fr', alignItems: 'start' }}>
        <Card title="Profile Details">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input
              label="Full Name"
              name="full_name"
              required
              value={form.full_name}
              onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
              error={error}
            />
            <Input
              label="Email Address"
              value={profile?.email || ''}
              disabled
              hint="Your registered sign-in email cannot be changed"
            />
            <Input
              label="Phone Number"
              name="phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98765 43210"
            />
            <div className="form-grid-2">
              <Select
                label="Country"
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                options={[
                  { value: 'IN', label: 'India (IN)' },
                  { value: 'US', label: 'United States (US)' },
                  { value: 'CH', label: 'Switzerland (CH)' },
                  { value: 'JP', label: 'Japan (JP)' },
                  { value: 'CA', label: 'Canada (CA)' },
                  { value: 'NO', label: 'Norway (NO)' },
                  { value: 'GB', label: 'United Kingdom (GB)' },
                ]}
              />
              <Select
                label="Preferred Currency"
                value={form.preferred_currency}
                onChange={(e) =>
                  setForm((p) => ({ ...p, preferred_currency: e.target.value }))
                }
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
              <Button type="submit" disabled={saving}>
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card title="Account Summary">
            <div style={{ display: 'grid', gap: 10, fontSize: '0.86rem' }}>
              <div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.76rem' }}>Account Reference</div>
                <code style={{ wordBreak: 'break-all', fontWeight: 600 }}>
                  {String(profile?.user_id || '').slice(-8).toUpperCase()}
                </code>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.76rem' }}>Profile Version</div>
                <strong>v{profile?.item_version || 1}</strong>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.76rem' }}>Last Updated</div>
                <span>{formatDateTime(profile?.updated_at)}</span>
              </div>
            </div>
          </Card>

          <Card>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Shield size={20} color="var(--color-secondary-dark)" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                <strong style={{ color: 'var(--color-heading)', display: 'block', marginBottom: 4 }}>
                  Account Security
                </strong>
                Your account is protected with encrypted sign-in. Your password is never stored
                inside your profile details.
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
