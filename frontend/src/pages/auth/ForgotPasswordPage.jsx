import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { authService } from '../../services/auth/authService';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/validators';

export function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authService.requestPasswordReset({ email });
      showToast(res.message, 'info');
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    if (!code || code.trim().length < 4) {
      setError('Enter the verification code (e.g. 123456 in mock mode).');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await authService.confirmPasswordReset({ email, code, newPassword });
      showToast('Mock password reset successful. You may now sign in.', 'success');
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Prepared for Amazon Cognito ForgotPassword & ConfirmForgotPassword flows."
    >
      {step === 1 && (
        <form onSubmit={handleRequestCode} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && (
            <div style={{ color: 'var(--color-danger)', fontSize: '0.86rem' }}>{error}</div>
          )}
          <Input
            label="Registered Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav.sample@example.com"
          />
          <Button type="submit" size="lg" disabled={loading}>
            <KeyRound size={17} />
            {loading ? 'Sending verification code...' : 'Send Verification Code'}
          </Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleConfirmReset} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && (
            <div style={{ color: 'var(--color-danger)', fontSize: '0.86rem' }}>{error}</div>
          )}
          <Input
            label="Verification Code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter 6-digit mock code (e.g. 482910)"
          />
          <Input
            label="New Password"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 6 characters"
          />
          <Button type="submit" size="lg" disabled={loading}>
            {loading ? 'Updating password...' : 'Confirm Password Reset'}
          </Button>
        </form>
      )}

      {step === 3 && (
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <CheckCircle2 size={42} color="var(--color-success)" />
          <p style={{ color: 'var(--color-text-muted)' }}>
            Password reset completed in Mock Cognito mode for <strong>{email}</strong>.
          </p>
          <Button onClick={() => navigate('/login')}>Return to Sign In</Button>
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        <Link
          to="/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.88rem',
            color: 'var(--color-secondary-dark)',
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={15} /> Back to Sign In
        </Link>
      </div>
    </AuthLayout>
  );
}
