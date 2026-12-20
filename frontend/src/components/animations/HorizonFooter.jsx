import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Snowflake } from 'lucide-react';

const STARS = [
  { left: '12%', top: '18%', delay: 0 },
  { left: '28%', top: '12%', delay: 0.6 },
  { left: '46%', top: '22%', delay: 1.1 },
  { left: '68%', top: '14%', delay: 0.4 },
  { left: '84%', top: '20%', delay: 0.9 },
];

export function HorizonFooter() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.footer
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      style={{
        position: 'relative',
        marginTop: 72,
        padding: '64px 24px 36px',
        background: 'linear-gradient(180deg, rgba(7,17,34,0) 0%, rgba(6,14,28,0.96) 28%)',
        overflow: 'hidden',
        borderTop: '1px solid rgba(148, 197, 255, 0.14)',
      }}
    >
      {/* Twinkling stars */}
      {!prefersReducedMotion &&
        STARS.map((star, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            animate={{ opacity: [0.25, 0.9, 0.25] }}
            transition={{ duration: 3.2, repeat: Infinity, delay: star.delay }}
            style={{
              position: 'absolute',
              left: star.left,
              top: star.top,
              width: 3,
              height: 3,
              borderRadius: '50%',
              background: '#e5b45b',
              boxShadow: '0 0 8px rgba(229, 180, 91, 0.7)',
              pointerEvents: 'none',
            }}
          />
        ))}

      {/* Mountain Horizon Silhouette */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          height: 90,
          opacity: 0.22,
          pointerEvents: 'none',
        }}
      >
        <path
          d="M0,120 L0,85 L180,38 L340,78 L520,22 L720,74 L920,18 L1120,66 L1300,32 L1440,70 L1440,120 Z"
          fill="#65a9d8"
        />
      </svg>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          maxWidth: 1180,
          margin: '0 auto',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Snowflake size={20} color="#e5b45b" />
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '1rem',
                color: '#f4f9ff',
              }}
            >
              MUSAFIR
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              Intelligent Winter Travel Planning &amp; Weather-Aware Itineraries
            </div>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 20, fontSize: '0.86rem' }}
        >
          <Link to="/destinations" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>
            Destinations
          </Link>
          <Link to="/trips/create" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>
            Plan Trip
          </Link>
          <Link to="/simulations" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>
            Weather Simulations
          </Link>
          <Link to="/login" style={{ color: 'var(--color-accent-text)', textDecoration: 'none' }}>
            Sign In
          </Link>
        </nav>
      </div>
    </motion.footer>
  );
}
