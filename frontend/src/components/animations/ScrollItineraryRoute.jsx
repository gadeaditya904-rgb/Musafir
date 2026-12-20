import { useRef } from 'react';
import { motion, useScroll, useSpring, useReducedMotion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';

const DEFAULT_STOPS = [
  {
    day: 'Day 01',
    title: 'Arrival & Alpine Acclimatization',
    location: 'Manali Old Town · 2,050m',
    detail: 'Check into timber chalet, evening cedar-wood promenade, and gear check.',
    image:
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
  },
  {
    day: 'Day 02',
    title: 'Solang Ridge & Powder Descent',
    location: 'Solang Valley · 2,560m',
    detail: 'Morning ski window in crisp visibility, followed by thermal spring recovery.',
    image:
      'https://images.unsplash.com/photo-1551524559-8af4e6624178?auto=format&fit=crop&w=800&q=80',
  },
  {
    day: 'Day 03',
    title: 'High-Pass Scenic Traverse',
    location: 'Atal Tunnel & Sissu · 3,100m',
    detail: 'Cross into Lahaul snowfields with AI-monitored road & wind advisories.',
    image:
      'https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?auto=format&fit=crop&w=800&q=80',
  },
];

export function ScrollItineraryRoute({ stops = DEFAULT_STOPS }) {
  const containerRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.6'],
  });

  const pathLength = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
  });

  return (
    <div ref={containerRef} style={{ position: 'relative', padding: '16px 0' }}>
      {/* Animated SVG Route Line */}
      <svg
        viewBox="0 0 24 400"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 18,
          top: 28,
          bottom: 28,
          width: 24,
          height: 'calc(100% - 56px)',
          pointerEvents: 'none',
        }}
      >
        <path
          d="M12 0 C 20 80, 4 160, 12 240 C 20 320, 4 360, 12 400"
          fill="none"
          stroke="rgba(148, 197, 255, 0.2)"
          strokeWidth="2"
          strokeDasharray="4 6"
        />
        <motion.path
          d="M12 0 C 20 80, 4 160, 12 240 C 20 320, 4 360, 12 400"
          fill="none"
          stroke="#e5b45b"
          strokeWidth="2.5"
          style={{ pathLength: prefersReducedMotion ? 1 : pathLength }}
        />
      </svg>

      <div style={{ display: 'grid', gap: 22, paddingLeft: 54 }}>
        {stops.map((stop, idx) => (
          <motion.div
            key={stop.day}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: idx * 0.08 }}
            style={{
              position: 'relative',
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 16,
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 110px',
              gap: 16,
              alignItems: 'center',
            }}
          >
            {/* Pin */}
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 0.6 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 320, damping: 16 }}
              style={{
                position: 'absolute',
                left: -45,
                top: 22,
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: '#0f2240',
                border: '2px solid #e5b45b',
                color: '#e5b45b',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <MapPin size={12} />
            </motion.div>

            <div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#e5b45b',
                }}
              >
                {stop.day} · {stop.location}
              </span>
              <h4
                style={{
                  margin: '4px 0 6px',
                  fontSize: '1.05rem',
                  fontFamily: 'var(--font-display)',
                  color: 'var(--color-heading)',
                }}
              >
                {stop.title}
              </h4>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                {stop.detail}
              </p>
            </div>

            <div
              style={{
                width: 110,
                height: 82,
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
              }}
            >
              <SafeImage
                src={stop.image}
                alt={stop.title}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
