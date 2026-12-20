import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { RotateCcw, MapPin } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';

export function PolaroidStack({ items = [] }) {
  const prefersReducedMotion = useReducedMotion();
  const [cards, setCards] = useState(items);

  const handleDismissTop = () => {
    setCards((prev) => {
      if (prev.length <= 1) return prev;
      return prev.slice(1);
    });
  };

  const handleReset = () => {
    setCards(items);
  };

  if (!items.length) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 320,
          height: 360,
          touchAction: 'pan-y',
        }}
      >
        <AnimatePresence>
          {cards
            .slice(0, 4)
            .reverse()
            .map((card, reversedIdx, arr) => {
              const stackIndex = arr.length - 1 - reversedIdx;
              const isTop = stackIndex === 0;
              const rotateDeg = stackIndex === 0 ? -1.5 : stackIndex % 2 === 0 ? -4 : 4;

              return (
                <motion.div
                  key={card.id}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: '#f8fbff',
                    color: '#0f243d',
                    borderRadius: 14,
                    padding: '12px 12px 22px',
                    boxShadow: '0 20px 44px rgba(2, 8, 22, 0.45)',
                    cursor: isTop ? 'grab' : 'default',
                    zIndex: 10 - stackIndex,
                    transformOrigin: 'center center',
                  }}
                  initial={{ scale: 0.94, opacity: 0 }}
                  animate={{
                    scale: 1 - stackIndex * 0.04,
                    y: stackIndex * 10,
                    rotate: rotateDeg,
                    opacity: 1,
                  }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { x: 260, opacity: 0, rotate: 14, transition: { duration: 0.25 } }
                  }
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  drag={isTop && !prefersReducedMotion ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.65}
                  whileDrag={{ scale: 1.03, cursor: 'grabbing' }}
                  onDragEnd={(_, info) => {
                    if (Math.abs(info.offset.x) > 85 && cards.length > 1) {
                      handleDismissTop();
                    }
                  }}
                  onClick={() => {
                    if (isTop && cards.length > 1) handleDismissTop();
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: 255,
                      borderRadius: 8,
                      overflow: 'hidden',
                      background: '#0f2240',
                    }}
                  >
                    <SafeImage
                      src={card.image}
                      alt={card.title}
                      loading="lazy"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        pointerEvents: 'none',
                      }}
                    />
                  </div>
                  <div
                    style={{
                      marginTop: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0 4px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontWeight: 700,
                          fontSize: '0.98rem',
                        }}
                      >
                        {card.title}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: '0.76rem',
                          color: '#46607a',
                        }}
                      >
                        <MapPin size={12} />
                        <span>{card.subtitle}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>
                      {isTop ? 'Swipe / Tap' : ''}
                    </span>
                  </div>
                </motion.div>
              );
            })}
        </AnimatePresence>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
          {cards.length} of {items.length} postcards remaining
        </span>
        {cards.length < items.length && (
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid var(--glass-border)',
              background: 'var(--glass-bg)',
              color: 'var(--color-heading)',
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={13} />
            Explore Again
          </button>
        )}
      </div>
    </div>
  );
}
