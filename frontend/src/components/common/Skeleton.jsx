import './common.css';

export function Skeleton({ width = '100%', height = 18, style = {}, className = '' }) {
  return (
    <div
      className={`wt-skeleton skeleton-pulse ${className}`}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className="grid-cards-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="wt-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Skeleton height={150} style={{ borderRadius: 10 }} />
          <Skeleton width="65%" height={20} />
          <Skeleton width="90%" height={14} />
          <Skeleton width="45%" height={14} />
        </div>
      ))}
    </div>
  );
}
