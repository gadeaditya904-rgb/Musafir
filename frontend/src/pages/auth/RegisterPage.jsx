import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Input, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/validators';

export function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    country: 'IN',
    preferred_currency: 'INR',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.full_name.trim()) nextErrors.full_name = 'Full name is required.';
    if (!isValidEmail(form.email)) nextErrors.email = 'Valid email is required.';
    if (!form.password || form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        country: form.country,
        preferred_currency: form.preferred_currency,
      });
      showToast('Account created! Welcome to MUSAFIR.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your WinterTrip account"
      subtitle="Create your MUSAFIR account to start planning snowy getaways."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {errors.form && (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              background: 'var(--color-danger-soft)',
              color: 'var(--color-danger)',
              fontSize: '0.86rem',
            }}
          >
            {errors.form}
          </div>
        )}

        <Input
          label="Full Name"
          name="full_name"
          required
          value={form.full_name}
          onChange={handleChange}
          error={errors.full_name}
          placeholder="e.g. Riya Verma"
        />

        <Input
          label="Email Address"
          name="email"
          type="email"
          required
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="riya@example.com"
        />

        <Input
          label="Phone Number"
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder="+91 98765 00000 (optional)"
        />

        <div className="form-grid-2">
          <Select
            label="Country"
            name="country"
            value={form.country}
            onChange={handleChange}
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
            name="preferred_currency"
            value={form.preferred_currency}
            onChange={handleChange}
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

        <Input
          label="Password"
          name="password"
          type="password"
          required
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          hint="Handled via Amazon Cognito in production; never stored in mock profile."
          placeholder="Minimum 6 characters"
        />

        <Button type="submit" size="lg" disabled={submitting} style={{ marginTop: 4 }}>
          <UserPlus size={18} />
          {submitting ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>

      <p
        style={{
          marginTop: 18,
          textAlign: 'center',
          fontSize: '0.88rem',
          color: 'var(--color-text-muted)',
        }}
      >
        Already registered?{' '}
        <Link to="/login" style={{ color: 'var(--color-secondary-dark)', fontWeight: 700 }}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
