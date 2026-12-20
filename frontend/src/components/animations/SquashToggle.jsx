import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * A. Toggle Squash Animation
 * Knob stretches slightly in the direction of movement, then settles back to a circle.
 */
export function SquashToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
}) {
  const prefersReduced = useReducedMotion();
  const [animating, setAnimating] = useState(false);

  const handleToggle = () => {
    if (disabled) return;
    setAnimating(true);
    onChange?.(!checked);
    setTimeout(() => setAnimating(false), 260);
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        padding: '8px 4px',
      }}
    >
      {(label || description) && (
        <label
          htmlFor={id}
          style={{ cursor: disabled ? 'not-allowed' : 'pointer', flex: 1 }}
        >
          {label && (
            <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--color-heading)' }}>
              {label}
            </div>
          )}
          {description && (
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
              {description}
            </div>
          )}
        </label>
      )}

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        aria-label={label || 'Toggle setting'}
        disabled={disabled}
        onClick={handleToggle}
        style={{
          width: 52,
          height: 30,
          borderRadius: 999,
          padding: 3,
          border: checked
            ? '1px solid rgba(59, 130, 182, 0.7)'
            : '1px solid var(--color-border-strong)',
          background: checked
            ? 'linear-gradient(135deg, #142B45 0%, #3B82B6 100%)'
            : 'rgba(203, 219, 236, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          cursor: disabled ? 'not-allowed' : 'pointer',
          position: 'relative',
          flexShrink: 0,
          transition: 'background 0.22s ease, border-color 0.22s ease',
          boxShadow: 'inset 0 1px 3px rgba(12, 27, 45, 0.16)',
        }}
      >
        <motion.span
          layout
          transition={
            prefersReduced
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 520, damping: 28 }
          }
          animate={
            prefersReduced
              ? {}
              : animating
              ? { scaleX: 1.32, scaleY: 0.82 }
              : { scaleX: 1, scaleY: 1 }
          }
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: '#FFFFFF',
            boxShadow: '0 2px 6px rgba(12, 27, 45, 0.24)',
            transformOrigin: checked ? 'right center' : 'left center',
          }}
        />
      </button>
    </div>
  );
}
