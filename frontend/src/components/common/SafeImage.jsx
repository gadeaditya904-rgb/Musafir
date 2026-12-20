import { useState } from 'react';
import { MountainSnow } from 'lucide-react';

/**
 * Image component with guaranteed graceful SVG/alpine fallback when offline or blocked,
 * ensuring zero broken image icons.
 */
export function SafeImage({
  src,
  alt,
  label,
  height = 180,
  className = '',
  style = {},
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={className}
        role="img"
        aria-label={alt}
        style={{
          height,
          width: '100%',
          background:
            'linear-gradient(135deg, #142B45 0%, #1F4770 55%, #65A9D8 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          color: '#FFFFFF',
          position: 'relative',
          overflow: 'hidden',
          ...style,
        }}
      >
        <svg
          viewBox="0 0 400 160"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0.28,
          }}
        >
          <polygon points="0,160 85,52 175,160" fill="#FFFFFF" />
          <polygon points="110,160 225,28 345,160" fill="#DCEEFF" />
          <polygon points="240,160 330,68 400,160" fill="#FFFFFF" />
        </svg>
        <MountainSnow size={32} style={{ position: 'relative', opacity: 0.92 }} />
        {label && (
          <span
            style={{
              position: 'relative',
              fontSize: '0.85rem',
              fontWeight: 600,
              letterSpacing: '0.02em',
              opacity: 0.95,
            }}
          >
            {label}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
      style={{
        width: '100%',
        height,
        objectFit: 'cover',
        backgroundColor: '#142B45',
        ...style,
      }}
    />
  );
}
