import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';

/**
 * Continuous infinite marquee strip of cities with WCAG 2.2.2 Pause/Play toggle.
 * Clicking a pill switches the active dynamic city theme across the page.
 */
export function DestinationMarquee({ items = [], activeId, onSelect }) {
  const [paused, setPaused] = useState(false);
  const prefersReduced = useReducedMotion();

  if (!items.length) return null;
  const doubled = [...items, ...items];

  return (
    <div
      className="glass-panel"
      style={{
        borderRadius: 'var(--radius-lg)',
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? 'Play destination ticker' : 'Pause destination ticker'}
        style={{
          flexShrink: 0,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 11px',
          borderRadius: 999,
          border: '1px solid var(--color-border-strong)',
          background: 'var(--color-surface-subtle)',
          color: 'var(--color-heading)',
          fontSize: '0.75rem',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {paused ? <Play size={12} /> : <Pause size={12} />}
        {paused ? 'Play' : 'Live Vibes'}
      </button>

      <div style={{ flex: 1, overflow: 'hidden', maskImage: 'linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent)' }}>
        <motion.div
          animate={
            paused || prefersReduced
              ? { x: 0 }
              : { x: ['0%', '-50%'] }
          }
          transition={
            paused || prefersReduced
              ? { duration: 0 }
              : { duration: 36, repeat: Infinity, ease: 'linear' }
          }
          style={{
            display: 'flex',
            gap: 10,
            width: 'max-content',
          }}
        >
          {doubled.map((dest, idx) => {
            const isActive = dest.destination_id === activeId;
            return (
              <button
                key={`${dest.destination_id}-${idx}`}
                type="button"
                onClick={() => onSelect?.(dest.destination_id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 14px',
                  borderRadius: 999,
                  border: isActive
                    ? '1px solid var(--color-secondary-dark)'
                    : '1px solid var(--glass-border)',
                  background: isActive
                    ? 'var(--color-secondary-soft)'
                    : 'var(--color-surface-subtle)',
                  color: 'var(--color-heading)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: dest.accentHex || '#38BDF8',
                    boxShadow: `0 0 8px ${dest.accentHex || '#38BDF8'}`,
                  }}
                />
                <span>{dest.destination_name}</span>
                <span style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)' }}>
                  {dest.state_region}
                </span>
              </button>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
