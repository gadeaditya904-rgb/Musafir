import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const SESSION_KEY = 'wt_compass_preloader_done';

export function CompassPreloader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.sessionStorage.getItem(SESSION_KEY) === '1') return false;
    return true;
  });

  useEffect(() => {
    if (!visible) return undefined;
    const duration = prefersReducedMotion ? 250 : 1150;
    const timer = window.setTimeout(() => {
      window.sessionStorage.setItem(SESSION_KEY, '1');
      setVisible(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="compass-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'radial-gradient(circle at 50% 42%, #0f2442 0%, #060e1c 75%)',
            color: '#f4f9ff',
            pointerEvents: 'all',
          }}
          aria-label="Loading MUSAFIR"
        >
          <div style={{ position: 'relative', width: 96, height: 96 }}>
            <svg viewBox="0 0 100 100" width="96" height="96" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="rgba(125, 211, 252, 0.25)"
                strokeWidth="1.2"
              />
              <circle
                cx="50"
                cy="50"
                r="36"
                fill="none"
                stroke="rgba(229, 180, 91, 0.3)"
                strokeWidth="0.9"
                strokeDasharray="2 4"
              />
              <text
                x="50"
                y="14"
                textAnchor="middle"
                fill="#e5b45b"
                fontSize="8"
                fontWeight="700"
                letterSpacing="1"
              >
                N
              </text>
            </svg>

            <motion.svg
              viewBox="0 0 100 100"
              width="96"
              height="96"
              style={{ position: 'absolute', inset: 0 }}
              initial={{ rotate: prefersReducedMotion ? 0 : -145 }}
              animate={{ rotate: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.1 }
                  : { type: 'spring', stiffness: 110, damping: 14, mass: 0.9 }
              }
              aria-hidden="true"
            >
              {/* North needle (Champagne Gold) */}
              <polygon points="50,20 55,50 45,50" fill="#e5b45b" />
              {/* South needle (Glacier Silver) */}
              <polygon points="50,80 55,50 45,50" fill="rgba(203, 213, 225, 0.45)" />
              <circle cx="50" cy="50" r="3.5" fill="#f4f9ff" />
            </motion.svg>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: prefersReducedMotion ? 0 : 0.25, duration: 0.45 }}
            style={{
              marginTop: 18,
              textAlign: 'center',
              fontFamily: 'var(--font-display)',
            }}
          >
            <div
              style={{
                fontSize: '1.15rem',
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: '#f4f9ff',
              }}
            >
              WinterTrip <span style={{ color: '#e5b45b' }}>AI</span>
            </div>
            <div
              style={{
                fontSize: '0.72rem',
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: 'rgba(154, 181, 212, 0.85)',
                marginTop: 4,
              }}
            >
              Charting Winter Horizons
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
