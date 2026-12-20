import { motion, useReducedMotion } from 'framer-motion';

/**
 * Scroll-triggered staggered section / item entrance reveal.
 */
export function ScrollReveal({
  children,
  delay = 0,
  direction = 'up',
  style = {},
  className = '',
}) {
  const prefersReduced = useReducedMotion();

  const offsets = {
    up: { y: 26, x: 0 },
    down: { y: -26, x: 0 },
    left: { x: 28, y: 0 },
    right: { x: -28, y: 0 },
    none: { x: 0, y: 0 },
  };
  const initialOffset = offsets[direction] || offsets.up;

  return (
    <motion.div
      initial={
        prefersReduced
          ? { opacity: 1 }
          : { opacity: 0, ...initialOffset, scale: 0.98 }
      }
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.55,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      style={style}
      className={className}
    >
      {children}
    </motion.div>
  );
}
