import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * B. Hold-to-Confirm Animation
 * User must hold the button for `holdDuration` ms to trigger `onConfirm`.
 * Releasing early cancels and smoothly resets progress to 0%.
 */
export function HoldToConfirmButton({
  onConfirm,
  children = 'Hold to Confirm',
  holdingLabel = 'Keep holding...',
  holdDuration = 1100,
  variant = 'danger',
  size = 'md',
  disabled = false,
  className = '',
  style = {},
}) {
  const prefersReduced = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(0);

  const stopHold = (reset = true) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (reset) {
      setProgress(0);
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startHold = () => {
    if (disabled || completed) return;
    setHolding(true);
    startRef.current = performance.now();

    const step = (now) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / holdDuration);
      setProgress(pct);
      if (pct >= 1) {
        stopHold(false);
        setCompleted(true);
        Promise.resolve(onConfirm?.()).finally(() => {
          setTimeout(() => {
            setCompleted(false);
            setProgress(0);
          }, 450);
        });
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const sizeClass = size === 'sm' ? 'wt-btn-sm' : size === 'lg' ? 'wt-btn-lg' : '';

  return (
    <motion.button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={() => stopHold(true)}
      onPointerLeave={() => stopHold(true)}
      onPointerCancel={() => stopHold(true)}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          stopHold(true);
        }
      }}
      whileTap={prefersReduced ? {} : { scale: 0.97 }}
      className={`wt-btn wt-btn-${variant} ${sizeClass} ${className}`.trim()}
      style={{
        position: 'relative',
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'none',
        ...style,
      }}
      aria-label={typeof children === 'string' ? `${children} (press and hold)` : 'Hold to confirm'}
    >
      {/* Animated fill overlay */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: `${Math.round(progress * 100)}%`,
          background:
            variant === 'danger'
              ? 'rgba(255, 255, 255, 0.28)'
              : 'rgba(101, 169, 216, 0.35)',
          transition: holding ? 'none' : 'width 0.18s ease-out',
          pointerEvents: 'none',
        }}
      />
      <span style={{ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
        {holding ? holdingLabel : completed ? 'Confirmed' : children}
      </span>
    </motion.button>
  );
}
