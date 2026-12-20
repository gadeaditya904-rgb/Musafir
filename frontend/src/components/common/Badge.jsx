import './common.css';

export function Badge({ children, variant = 'glacier', className = '' }) {
  return (
    <span className={`wt-badge wt-badge-${variant} ${className}`.trim()}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || '').toUpperCase();
  const map = {
    ACTIVE: { variant: 'success', label: 'Active' },
    PLANNED: { variant: 'glacier', label: 'Planned' },
    COMPLETED: { variant: 'navy', label: 'Completed' },
    ARCHIVED: { variant: 'muted', label: 'Archived' },
    VERIFIED: { variant: 'success', label: 'Verified' },
    DRAFT: { variant: 'gold', label: 'Draft Sample' },
    CONFIRMED: { variant: 'success', label: 'Confirmed' },
    REPLACED: { variant: 'warning', label: 'Replaced' },
    CANCELLED: { variant: 'danger', label: 'Cancelled' },
    OWNER: { variant: 'gold', label: 'Owner' },
    ADMIN: { variant: 'navy', label: 'Admin' },
    MEMBER: { variant: 'glacier', label: 'Member' },
    ESTIMATE: { variant: 'glacier', label: 'Estimate' },
    SIMULATED: { variant: 'gold', label: 'Simulated' },
  };
  const cfg = map[s] || { variant: 'muted', label: status || 'Unknown' };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
