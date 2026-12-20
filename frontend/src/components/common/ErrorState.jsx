import { AlertCircle } from 'lucide-react';
import { Button } from './Button';
import './common.css';

export function ErrorState({
  title = 'Unable to load data',
  message = 'Something went wrong while fetching records.',
  onRetry,
}) {
  return (
    <div className="wt-state-box" role="alert">
      <div className="wt-state-icon wt-state-icon-danger">
        <AlertCircle size={24} />
      </div>
      <h3 style={{ fontSize: '1.08rem', color: 'var(--color-danger)' }}>{title}</h3>
      <p style={{ color: 'var(--color-text-muted)', maxWidth: 440, fontSize: '0.92rem' }}>
        {message}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}
