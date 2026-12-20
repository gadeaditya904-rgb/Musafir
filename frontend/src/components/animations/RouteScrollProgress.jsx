import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { Plane } from 'lucide-react';

export function RouteScrollProgress() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001,
  });

  const activeProgress = prefersReducedMotion ? scrollYProgress : smoothProgress;
  const planeLeft = useTransform(activeProgress, [0, 1], ['2%', '96%']);
  const routeWidth = useTransform(activeProgress, [0, 1], ['0%', '100%']);

  return (
    <div
      className="wt-route-progress"
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '100%',
        height: 16,
        display: 'flex',
        alignItems: 'center',
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Base dashed track */}
      <div
        style={{
          position: 'absolute',
          left: '2%',
          right: '2%',
          height: 1,
          borderTop: '1px dashed rgba(148, 197, 255, 0.35)',
        }}
      />
      {/* Active progress trail */}
      <motion.div
        style={{
          position: 'absolute',
          left: '2%',
          height: 1.5,
          width: routeWidth,
          maxWidth: '96%',
          background: 'linear-gradient(90deg, rgba(125,211,252,0.4), #e5b45b)',
        }}
      />
      {/* Traveling airplane */}
      <motion.div
        style={{
          position: 'absolute',
          left: planeLeft,
          transform: 'translateX(-50%)',
          color: '#e5b45b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          filter: 'drop-shadow(0 0 6px rgba(229, 180, 91, 0.55))',
        }}
      >
        <Plane size={13} strokeWidth={2.2} style={{ transform: 'rotate(45deg)' }} />
      </motion.div>
    </div>
  );
}
