import { useState } from 'react';
import { Pause, Play } from 'lucide-react';

const FLAKES = Array.from({ length: 16 }).map((_, i) => ({
  id: i,
  left: `${(i * 6.3 + 3) % 97}%`,
  size: 4 + (i % 4) * 2,
  duration: `${5.5 + (i % 5) * 1.3}s`,
  delay: `${(i % 7) * 0.7}s`,
}));

/**
 * Subtle snowfall layer with a visible Pause/Play button (WCAG 2.2.2 compliant).
 */
export function SnowCanvas({ showControl = true }) {
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div
        className={`snow-layer ${paused ? 'snow-paused' : ''}`}
        aria-hidden="true"
      >
        {FLAKES.map((f) => (
          <span
            key={f.id}
            className="snow-flake"
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              '--snow-duration': f.duration,
              '--snow-delay': f.delay,
            }}
          />
        ))}
      </div>
      {showControl && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            zIndex: 3,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 10px',
            borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.24)',
            background: 'rgba(12, 27, 45, 0.45)',
            color: '#fff',
            fontSize: '0.73rem',
            fontWeight: 600,
            cursor: 'pointer',
            backdropFilter: 'blur(6px)',
          }}
          aria-label={paused ? 'Play snow effect' : 'Pause snow effect'}
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
          {paused ? 'Play Snow' : 'Pause Snow'}
        </button>
      )}
    </>
  );
}
