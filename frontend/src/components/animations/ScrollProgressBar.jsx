import { motion, useScroll, useSpring, useReducedMotion } from 'framer-motion';

/**
 * Top neon frost scroll-progress bar driven by page scroll position.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const prefersReduced = useReducedMotion();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        transformOrigin: '0% 50%',
        scaleX,
        background: 'linear-gradient(90deg, #38BDF8 0%, #818CF8 50%, #E5B45B 100%)',
        zIndex: 999,
        boxShadow: '0 0 12px rgba(56, 189, 248, 0.7)',
      }}
    />
  );
}
