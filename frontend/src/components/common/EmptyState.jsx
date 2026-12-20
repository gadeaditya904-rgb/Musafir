import { Snowflake } from 'lucide-react';
import './common.css';

export function EmptyState({
  icon: Icon = Snowflake,
  title = 'Nothing here yet',
  description = 'No records match your current view.',
  action,
}) {
  return (
    <div className="wt-state-box anim-fade-up">
      <div className="wt-state-icon">
        <Icon size={24} />
      </div>
      <h3 style={{ fontSize: '1.08rem', color: 'var(--color-heading)' }}>{title}</h3>
      <p style={{ color: 'var(--color-text-muted)', maxWidth: 420, fontSize: '0.92rem' }}>
        {description}
      </p>
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
