import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { getDestinationMedia } from '../../data/presentation/destinationMedia';

/**
 * Dynamic Destination Background with image preloading, smooth crossfade,
 * readability gradient overlay, and guaranteed alpine fallback.
 */
export function DestinationBackdrop({
  destinationId,
  label = 'MUSAFIR',
  height = 320,
  borderRadius = 'var(--radius-xl)',
  children,
  style = {},
}) {
  const media = getDestinationMedia(destinationId);
  const [loadedUrl, setLoadedUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setFailed(false);
    if (!media.imageUrl) {
      setLoadedUrl('');
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setLoadedUrl(media.imageUrl);
    };
    img.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    img.src = media.imageUrl;
    return () => {
      cancelled = true;
    };
  }, [media.imageUrl]);

  return (
    <div
      style={{
        position: 'relative',
        minHeight: height,
        borderRadius,
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #0C1B2D 0%, #142B45 52%, #2B5C8F 100%)',
        boxShadow: 'var(--shadow-lg)',
        ...style,
      }}
    >
      {/* Fallback decorative SVG mountains */}
      <svg
        viewBox="0 0 800 320"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0.22,
          pointerEvents: 'none',
        }}
      >
        <polygon points="0,320 180,100 360,320" fill="#FFFFFF" />
        <polygon points="240,320 460,60 690,320" fill="#D5EAFF" />
        <polygon points="520,320 700,120 820,320" fill="#FFFFFF" />
      </svg>

      {/* Crossfading background photo */}
      <AnimatePresence mode="sync">
        {loadedUrl && !failed && (
          <motion.img
            key={loadedUrl}
            src={loadedUrl}
            alt={label}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              pointerEvents: 'none',
            }}
          />
        )}
      </AnimatePresence>

      {/* Readability gradient overlay */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(12, 27, 45, 0.36) 0%, rgba(12, 27, 45, 0.56) 45%, rgba(12, 27, 45, 0.88) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Foreground Content */}
      <div style={{ position: 'relative', zIndex: 2, height: '100%' }}>
        {children}
      </div>
    </div>
  );
}
