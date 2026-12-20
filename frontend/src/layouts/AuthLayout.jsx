import { useEffect, useState } from 'react';
import { Snowflake, Quote } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import PixelSnow from '../components/PixelSnow';

const WINTER_QUOTES = [
  {
    tag: 'Winter Wanderlust',
    text: 'In the depth of winter, I finally learned that within me there lay an invincible summer.',
    author: 'Albert Camus',
  },
  {
    tag: 'Alpine Spirit',
    text: 'The mountains are calling and I must go — especially when the peaks are dressed in snow.',
    author: 'WinterTrip Creed',
  },
  {
    tag: 'Arctic Magic',
    text: 'To appreciate the beauty of a snowflake, it is necessary to stand out in the cold.',
    author: 'Aristotle',
  },
  {
    tag: 'Snowy Horizons',
    text: 'Chase the snow, embrace the chill, and let every mountain pass tell a new story.',
    author: 'MUSAFIR',
  },
];

export function AuthLayout({ title, subtitle, children }) {
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % WINTER_QUOTES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const currentQuote = WINTER_QUOTES[quoteIdx];
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        background: 'transparent',
      }}
    >
      {/* Left Winter Editorial Brand Panel */}
      <div
        style={{
          position: 'relative',
          background:
            'linear-gradient(145deg, #0C1B2D 0%, #142B45 55%, #1D436B 100%)',
          color: '#FFFFFF',
          padding: '48px 44px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          minHeight: 340,
        }}
      >
        <PixelSnow
          color="#e0f2fe"
          variant="snowflake"
          density={0.45}
          speed={0.9}
          glow={0.7}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
        />

        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #65A9D8 0%, #3B82B6 100%)',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 8px 20px rgba(101, 169, 216, 0.35)',
              }}
            >
              <Snowflake size={24} color="#fff" />
            </div>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.35rem',
                  fontWeight: 800,
                }}
              >
                MUSAFIR
              </div>
              <div style={{ fontSize: '0.8rem', color: '#9FC6E8' }}>
                AWS Winter Hackathon Platform
              </div>
            </div>
          </div>

          <h1
            style={{
              color: '#FFFFFF',
              fontSize: 'clamp(1.75rem, 3vw, 2.45rem)',
              fontWeight: 800,
              lineHeight: 1.18,
              maxWidth: 480,
              marginBottom: 16,
            }}
          >
            Plan winter journeys engineered for shifting mountain weather.
          </h1>
          <p
            style={{
              color: '#C7DCF0',
              fontSize: '1rem',
              maxWidth: 460,
              lineHeight: 1.65,
            }}
          >
            Discover alpine destinations, organize day-by-day itineraries with version
            history, simulate weather disruptions, and track budgets and cold-weather
            packing lists in one workspace.
          </p>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            margin: '28px 0',
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'relative',
              width: '100%',
              height: 240,
              borderRadius: 20,
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.38)',
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1000&q=80&auto=format&fit=crop"
              alt="Snow-capped alpine peaks under a starry winter sky"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(12, 27, 45, 0.08) 0%, rgba(12, 27, 45, 0.72) 100%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 18,
                right: 18,
                bottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em', color: '#bae6fd', textTransform: 'uppercase' }}>
                  Alpine Expedition Ready
                </div>
                <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#FFFFFF' }}>
                  28+ Winter Cities · Live Weather Pivots
                </div>
              </div>
              <div
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.16)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.24)',
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}
              >
                -4°C · Clear Ridge
              </div>
            </div>
          </motion.div>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            marginTop: 'auto',
            paddingTop: 12,
          }}
        >
          <div
            style={{
              padding: '20px 22px',
              borderRadius: 18,
              background: 'rgba(255, 255, 255, 0.07)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              backdropFilter: 'blur(12px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 18,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flex: 1, minWidth: 0 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #38bdf8, #2563eb)',
                  color: '#FFFFFF',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)',
                }}
              >
                <Quote size={20} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={quoteIdx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                  >
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#bae6fd',
                        border: '1px solid rgba(186, 230, 253, 0.3)',
                        background: 'rgba(56, 189, 248, 0.1)',
                        marginBottom: 8,
                      }}
                    >
                      {currentQuote.tag}
                    </span>
                    <p
                      style={{
                        margin: '0 0 6px',
                        fontSize: '1.02rem',
                        fontWeight: 600,
                        lineHeight: 1.45,
                        color: '#F8FAFC',
                      }}
                    >
                      “{currentQuote.text}”
                    </p>
                    <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: 12 }}>
                      — {currentQuote.author}
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Animated Progress Bar */}
                <div
                  style={{
                    height: 3,
                    width: '100%',
                    maxWidth: 160,
                    borderRadius: 999,
                    background: 'rgba(255, 255, 255, 0.14)',
                    overflow: 'hidden',
                  }}
                >
                  <motion.div
                    key={`bar-${quoteIdx}`}
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 5, ease: 'linear' }}
                    style={{
                      height: '100%',
                      background: 'linear-gradient(90deg, #38bdf8, #E5B45B)',
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Pagination Dots */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              {WINTER_QUOTES.map((q, idx) => {
                const active = idx === quoteIdx;
                return (
                  <button
                    key={q.tag}
                    type="button"
                    aria-label={`Show quote ${idx + 1}`}
                    onClick={() => setQuoteIdx(idx)}
                    style={{
                      width: active ? 20 : 7,
                      height: 7,
                      borderRadius: 999,
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      background: active ? '#38bdf8' : 'rgba(255, 255, 255, 0.28)',
                      transition: 'width 0.25s ease, background 0.25s ease',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Container */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '36px 24px',
        }}
      >
        <div
          className="wt-card anim-fade-up"
          style={{ width: '100%', maxWidth: 460, padding: '32px 30px' }}
        >
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: 6 }}>{title}</h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
              {subtitle}
            </p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
