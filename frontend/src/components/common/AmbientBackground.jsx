import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useDynamicBackground } from '../../context/DynamicBackgroundContext';
import { getDestinationMedia } from '../../data/presentation/destinationMedia';

const PARTICLES = Array.from({ length: 18 }).map((_, i) => ({
  id: i,
  left: `${(i * 5.7 + 4) % 96}%`,
  top: `${(i * 11.3 + 7) % 90}%`,
  size: 3 + (i % 4) * 2,
  duration: 7 + (i % 6) * 2.2,
  delay: (i % 5) * 0.65,
}));

const TAB_MOOD_SHIFT = {
  default: { xShift: 0, yShift: 0, blur: 18, photoOpacity: 0.42 },
  overview: { xShift: 15, yShift: -10, blur: 16, photoOpacity: 0.46 },
  itinerary: { xShift: -28, yShift: 16, blur: 22, photoOpacity: 0.36 },
  activities: { xShift: 30, yShift: 22, blur: 20, photoOpacity: 0.38 },
  weather: { xShift: -18, yShift: -26, blur: 15, photoOpacity: 0.48 },
  budget: { xShift: 24, yShift: -18, blur: 24, photoOpacity: 0.32 },
  packing: { xShift: -24, yShift: 24, blur: 22, photoOpacity: 0.34 },
};

/**
 * Full-Viewport Dynamic City-Themed Atmospheric Background
 * Transitions city gradient, blurred city photo, dual glow orbs, and climate-matched particles.
 */
export function AmbientBackground() {
  const { sceneId, tabMood, themeMode } = useDynamicBackground();
  const media = getDestinationMedia(sceneId);
  const cityTheme = media.cityTheme || {};
  const mood = TAB_MOOD_SHIFT[tabMood] || TAB_MOOD_SHIFT.default;
  const [loadedUrl, setLoadedUrl] = useState('');
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!media.imageUrl) return;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setLoadedUrl(media.imageUrl);
    };
    img.src = media.imageUrl;
    return () => {
      cancelled = true;
    };
  }, [media.imageUrl]);

  const isAurora = themeMode === 'aurora';
  const particleType = cityTheme.particleType || 'snow';

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        overflow: 'hidden',
        pointerEvents: 'none',
        background: isAurora
          ? cityTheme.bgGradient || 'linear-gradient(145deg, #050B18 0%, #0B1932 50%, #102A4F 100%)'
          : 'linear-gradient(145deg, #C7DFF6 0%, #DCEBFA 48%, #BBD7F2 100%)',
        transition: 'background 0.8s ease',
      }}
    >
      {/* Dynamic City Photo Atmosphere */}
      <AnimatePresence mode="sync">
        {loadedUrl && (
          <motion.img
            key={loadedUrl}
            src={loadedUrl}
            alt=""
            initial={prefersReduced ? { opacity: isAurora ? mood.photoOpacity : 0.24 } : { opacity: 0, scale: 1.1 }}
            animate={{ opacity: isAurora ? mood.photoOpacity : 0.24, scale: 1.03 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: `blur(${mood.blur}px) saturate(145%)`,
              transformOrigin: 'center',
            }}
          />
        )}
      </AnimatePresence>

      {/* Atmospheric Readability Scrim */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isAurora
            ? 'radial-gradient(circle at 22% 18%, rgba(8, 18, 38, 0.34) 0%, rgba(5, 11, 24, 0.84) 78%)'
            : 'radial-gradient(circle at 22% 18%, rgba(214, 233, 252, 0.48) 0%, rgba(186, 217, 248, 0.78) 82%)',
        }}
      />

      {/* City Primary Glow Orb */}
      <motion.div
        animate={
          prefersReduced
            ? {}
            : {
                x: [mood.xShift, mood.xShift + 45, mood.xShift - 24, mood.xShift],
                y: [mood.yShift, mood.yShift - 30, mood.yShift + 22, mood.yShift],
                scale: [1, 1.14, 0.95, 1],
              }
        }
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          top: '-10%',
          left: '-6%',
          width: '50vw',
          height: '50vw',
          minWidth: 340,
          minHeight: 340,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${
            cityTheme.glowPrimary || 'rgba(56, 189, 248, 0.35)'
          } 0%, transparent 70%)`,
          filter: 'blur(38px)',
          transition: 'background 0.75s ease',
        }}
      />

      {/* City Secondary Glow Orb */}
      <motion.div
        animate={
          prefersReduced
            ? {}
            : {
                x: [-mood.xShift, -mood.xShift - 48, -mood.xShift + 26, -mood.xShift],
                y: [mood.yShift, mood.yShift + 36, mood.yShift - 20, mood.yShift],
                scale: [1, 0.92, 1.12, 1],
              }
        }
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          top: '16%',
          right: '-8%',
          width: '46vw',
          height: '46vw',
          minWidth: 320,
          minHeight: 320,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${
            cityTheme.glowSecondary || 'rgba(229, 180, 91, 0.25)'
          } 0%, transparent 70%)`,
          filter: 'blur(42px)',
          transition: 'background 0.75s ease',
        }}
      />

      {/* Aurora Sweep Ribbon (extra dramatic for aurora & snow cities) */}
      {(particleType === 'aurora' || particleType === 'snow') && !prefersReduced && (
        <motion.div
          animate={{ x: ['-8%', '8%', '-8%'], opacity: [0.22, 0.4, 0.22] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            top: '5%',
            left: '10%',
            right: '10%',
            height: '26vh',
            background: `linear-gradient(90deg, transparent 0%, ${
              cityTheme.glowPrimary || 'rgba(56, 189, 248, 0.3)'
            } 38%, ${cityTheme.glowSecondary || 'rgba(129, 140, 248, 0.25)'} 68%, transparent 100%)`,
            filter: 'blur(52px)',
            transform: 'rotate(-5deg)',
          }}
        />
      )}

      {/* Climate-Matched Animated Particles (Snowflakes / Royal Sparks / Mist Motes) */}
      {!prefersReduced &&
        PARTICLES.map((p) => {
          const isSpark = particleType === 'sparks';
          const isMist = particleType === 'mist';
          return (
            <motion.span
              key={`${particleType}-${p.id}`}
              initial={{
                y: isSpark ? 30 : -20,
                opacity: 0,
              }}
              animate={
                isSpark
                  ? {
                      y: [20, -90],
                      x: [0, (p.id % 2 === 0 ? 1 : -1) * 18],
                      opacity: [0, 0.85, 0],
                      scale: [0.7, 1.25, 0.6],
                    }
                  : isMist
                  ? {
                      x: [-25, 35],
                      y: [0, -14],
                      opacity: [0, 0.45, 0],
                    }
                  : {
                      y: [-20, 220],
                      x: [0, (p.id % 2 === 0 ? 1 : -1) * 26],
                      opacity: [0, 0.78, 0],
                    }
              }
              transition={{
                duration: p.duration,
                delay: p.delay,
                repeat: Infinity,
                ease: 'linear',
              }}
              style={{
                position: 'absolute',
                left: p.left,
                top: p.top,
                width: isMist ? p.size * 4 : p.size,
                height: isMist ? p.size * 4 : p.size,
                borderRadius: '50%',
                background: isSpark
                  ? cityTheme.accentHex || '#FDE68A'
                  : isAurora
                  ? 'rgba(255, 255, 255, 0.78)'
                  : 'rgba(20, 43, 69, 0.35)',
                filter: isMist ? 'blur(5px)' : isSpark ? 'blur(0.5px)' : 'none',
                boxShadow: isSpark ? `0 0 10px ${cityTheme.accentHex || '#FDE68A'}` : 'none',
              }}
            />
          );
        })}

      {/* Subtle Frost Micro-Grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isAurora
            ? 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)'
            : 'radial-gradient(rgba(20, 43, 69, 0.07) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          opacity: 0.48,
        }}
      />
    </div>
  );
}
