import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Heart, MapPin, Plane, ArrowRight, RotateCw, Calendar, Wallet } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';

export function BoardingPassCard({
  destination,
  media,
  isFavourite = false,
  onToggleFavourite,
  onDiscover,
  formattedBudget,
  formattedSeason,
}) {
  const [flipped, setFlipped] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setFlipped((prev) => !prev);
    }
  };

  return (
    <div
      className="wt-boarding-pass-perspective"
      style={{ perspective: 1200, height: 390, cursor: 'pointer' }}
      onMouseEnter={() => {
        if (window.matchMedia('(hover: hover)').matches) setFlipped(true);
      }}
      onMouseLeave={() => {
        if (window.matchMedia('(hover: hover)').matches) setFlipped(false);
      }}
      onClick={() => setFlipped((prev) => !prev)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`${destination.name} boarding pass. Press to flip for details.`}
    >
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0.15 }
            : { type: 'spring', stiffness: 210, damping: 24 }
        }
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* FRONT FACE */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            background: 'var(--glass-bg-strong)',
            border: '1px solid var(--glass-border)',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ position: 'relative', height: 210, overflow: 'hidden' }}>
            <SafeImage
              src={media?.heroImage || destination.imageUrl}
              alt={destination.name}
              loading="lazy"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(180deg, rgba(6,14,28,0.15) 0%, rgba(6,14,28,0.78) 100%)',
              }}
            />

            {/* Top Ticket Header */}
            <div
              style={{
                position: 'absolute',
                top: 12,
                left: 14,
                right: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: 'rgba(6, 14, 28, 0.7)',
                  color: '#e5b45b',
                  border: '1px solid rgba(229, 180, 91, 0.35)',
                }}
              >
                {destination.country || 'Winter Pass'}
              </span>

              {onToggleFavourite && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavourite(destination.destinationId);
                  }}
                  aria-label={isFavourite ? 'Remove from wishlist' : 'Add to wishlist'}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: '1px solid rgba(255,255,255,0.22)',
                    background: 'rgba(6, 14, 28, 0.65)',
                    color: isFavourite ? '#f87171' : '#f4f9ff',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Heart size={15} fill={isFavourite ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>

            {/* Passport Stamp Effect when Wishlisted */}
            <AnimatePresence>
              {isFavourite && (
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 1.45, rotate: -18 }
                  }
                  animate={{ opacity: 0.92, scale: 1, rotate: -12 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  style={{
                    position: 'absolute',
                    bottom: 14,
                    right: 14,
                    padding: '4px 10px',
                    border: '2px solid #e5b45b',
                    borderRadius: 6,
                    color: '#e5b45b',
                    fontSize: '0.66rem',
                    fontWeight: 800,
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    background: 'rgba(6, 14, 28, 0.55)',
                    boxShadow: 'inset 0 0 8px rgba(229, 180, 91, 0.25)',
                    pointerEvents: 'none',
                  }}
                >
                  WISHLISTED
                </motion.div>
              )}
            </AnimatePresence>

            <div style={{ position: 'absolute', bottom: 12, left: 14, right: 90 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: '1.22rem',
                  fontFamily: 'var(--font-display)',
                  color: '#f4f9ff',
                }}
              >
                {destination.name}
              </h3>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.78rem',
                  color: 'rgba(219, 233, 248, 0.85)',
                  marginTop: 2,
                }}
              >
                <MapPin size={12} />
                <span>{destination.region || destination.country}</span>
              </div>
            </div>
          </div>

          {/* Perforated Ticket Divider */}
          <div
            style={{
              position: 'relative',
              borderTop: '1px dashed rgba(148, 197, 255, 0.28)',
              margin: '0 14px',
            }}
          />

          {/* Ticket Stub Info */}
          <div
            style={{
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flex: 1,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '0.84rem',
                color: 'var(--color-text-muted)',
                lineHeight: 1.45,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {destination.description ||
                'Curated alpine routes, winter weather intelligence, and local experiences.'}
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 12,
                paddingTop: 10,
                borderTop: '1px solid var(--color-border)',
                fontSize: '0.76rem',
                color: 'var(--color-text-light)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Plane size={13} color="#e5b45b" />
                {formattedSeason || 'Dec – Feb'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#7dd3fc' }}>
                <RotateCw size={12} />
                Flip Pass
              </span>
            </div>
          </div>
        </div>

        {/* BACK FACE */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            borderRadius: 'var(--radius-lg)',
            background: 'linear-gradient(155deg, rgba(15, 34, 64, 0.96), rgba(7, 17, 34, 0.98))',
            border: '1px solid rgba(229, 180, 91, 0.35)',
            boxShadow: 'var(--shadow-lg)',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            color: '#f4f9ff',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <span
                style={{
                  fontSize: '0.7rem',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#e5b45b',
                  fontWeight: 700,
                }}
              >
                Boarding Details
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                {destination.country}
              </span>
            </div>

            <h4
              style={{
                margin: '0 0 12px',
                fontSize: '1.2rem',
                fontFamily: 'var(--font-display)',
              }}
            >
              {destination.name}
            </h4>

            <div style={{ display: 'grid', gap: 10, fontSize: '0.84rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dbe9f8' }}>
                <Wallet size={15} color="#e5b45b" />
                <span>Est. Daily: {formattedBudget || 'Flexible'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dbe9f8' }}>
                <Calendar size={15} color="#7dd3fc" />
                <span>Best Window: {formattedSeason || 'Winter Season'}</span>
              </div>
            </div>

            {destination.highlights?.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div
                  style={{
                    fontSize: '0.72rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    color: 'var(--color-text-muted)',
                    marginBottom: 6,
                  }}
                >
                  Sample Highlights
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: 16,
                    fontSize: '0.82rem',
                    color: '#cbd5e1',
                    display: 'grid',
                    gap: 4,
                  }}
                >
                  {destination.highlights.slice(0, 3).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDiscover?.(destination);
            }}
            style={{
              width: '100%',
              padding: '11px 16px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(229, 180, 91, 0.5)',
              background: 'linear-gradient(135deg, rgba(229, 180, 91, 0.22), rgba(56, 189, 248, 0.16))',
              color: '#f4f9ff',
              fontWeight: 600,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            <span>Discover Destination</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
