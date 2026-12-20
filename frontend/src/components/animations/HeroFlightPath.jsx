import { motion, useReducedMotion } from 'framer-motion';

export function HeroFlightPath() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '100%',
        height: 84,
        margin: '6px 0 12px',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox="0 0 900 90"
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        {/* Subtle curved flight arc */}
        <path
          id="wt-hero-flight-arc"
          d="M 40 72 Q 450 -10 860 58"
          fill="none"
          stroke="rgba(229, 180, 91, 0.28)"
          strokeWidth="1.5"
          strokeDasharray="5 7"
        />

        {/* Origin & Destination markers */}
        <circle cx="40" cy="72" r="3.5" fill="#e5b45b" />
        <text x="40" y="86" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="600" letterSpacing="1.5">
          ORIGIN
        </text>

        <circle cx="860" cy="58" r="3.5" fill="#7dd3fc" />
        <text x="852" y="76" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="600" letterSpacing="1.5">
          ALPINE
        </text>

        {/* Animated Airplane */}
        {!prefersReducedMotion && (
          <motion.g
            initial={{ offsetDistance: '0%', opacity: 0 }}
            animate={{ offsetDistance: '100%', opacity: [0, 1, 1, 0] }}
            transition={{
              duration: 7.5,
              repeat: Infinity,
              ease: 'easeInOut',
              repeatDelay: 1.2,
            }}
            style={{
              offsetPath: 'path("M 40 72 Q 450 -10 860 58")',
              offsetRotate: 'auto',
            }}
          >
            {/* Contrail */}
            <line
              x1="-28"
              y1="0"
              x2="-6"
              y2="0"
              stroke="rgba(244, 249, 255, 0.55)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Minimalist Airplane Silhouette */}
            <path
              d="M 10 0 L -4 -7 L -2 -1 L -9 -3 L -11 -1 L -5 0 L -11 1 L -9 3 L -2 1 L -4 7 Z"
              fill="#e5b45b"
            />
          </motion.g>
        )}
      </svg>
    </div>
  );
}
