import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CardSkeleton } from '../common/Skeleton';

/**
 * E. Skeleton Handoff Animation
 * Smoothly crossfades and glides from shimmer skeleton state into loaded content.
 */
export function SkeletonHandoff({
  loading,
  skeletonCount = 3,
  skeleton,
  children,
}) {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      {loading ? (
        <motion.div
          key="skeleton-state"
          initial={{ opacity: 0.7 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
        >
          {skeleton || <CardSkeleton count={skeletonCount} />}
        </motion.div>
      ) : (
        <motion.div
          key="content-state"
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
