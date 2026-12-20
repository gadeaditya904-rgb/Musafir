import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Home, LogIn, Sparkles } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/validators';
import { MOCK_USER_PROFILES } from '../../data/mock/usersData';

export function LoginPage() {
  const [email, setEmail] = useState('aarav.sample@example.com');
  const [password, setPassword] = useState('WinterTrip@2026');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!password || password.length < 4) {
      nextErrors.password = 'Enter your password (min 4 characters in mock mode).';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await login({ email, password });
      showToast(`Welcome back, ${res.profile.full_name}!`, 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('WinterTrip@2026');
    setSubmitting(true);
    try {
      const res = await login({ email: demoEmail, password: 'WinterTrip@2026' });
      showToast(`Signed in as ${res.profile.full_name} (Mock Cognito)`, 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to MUSAFIR"
      subtitle="Mock Cognito provider active — passwords are never persisted in profile data."
    >
      <div style={{ marginBottom: 14 }}>
        <Link to="/">
          <Button variant="ghost" size="sm" type="button">
            <Home size={15} /> Back to Home
          </Button>
        </Link>
      </div>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {errors.form && (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              background: 'var(--color-danger-soft)',
              color: 'var(--color-danger)',
              fontSize: '0.86rem',
              fontWeight: 500,
            }}
          >
            {errors.form}
          </div>
        )}

        <Input
          label="Email Address"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@example.com"
          autoComplete="email"
        />

        <Input
          label="Password"
          name="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          placeholder="Enter password"
          autoComplete="current-password"
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Link
            to="/forgot-password"
            style={{ fontSize: '0.84rem', color: 'var(--color-secondary-dark)', fontWeight: 600 }}
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" disabled={submitting}>
          <LogIn size={18} />
          {submitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <div
        style={{
          marginTop: 22,
          paddingTop: 18,
          borderTop: '1px solid var(--color-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.8rem',
            fontWeight: 700,
            color: 'var(--color-text-muted)',
            marginBottom: 10,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          <Sparkles size={14} color="var(--color-accent-dark)" />
          Quick Demo Accounts (Mock Users)
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {MOCK_USER_PROFILES.map((u) => (
            <Button
              key={u.user_id}
              variant="outline"
              size="sm"
              disabled={submitting}
              onClick={() => handleQuickDemo(u.email)}
            >
              {u.full_name} ({u.preferred_currency})
            </Button>
          ))}
        </div>
      </div>

      <p
        style={{
          marginTop: 20,
          textAlign: 'center',
          fontSize: '0.88rem',
          color: 'var(--color-text-muted)',
        }}
      >
        New to MUSAFIR?{' '}
        <Link
          to="/register"
          style={{ color: 'var(--color-secondary-dark)', fontWeight: 700 }}
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
