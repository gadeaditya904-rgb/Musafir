import { useEffect, useState } from 'react';
import {
  Compass,
  CalendarPlus,
  CloudSnow,
  MessageCircle,
  MapPin,
  HelpCircle,
  X,
  ArrowRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

const STORAGE_KEY = 'wintertrip_ai_guide_seen_v1';

const GUIDE_STEPS = [
  {
    icon: Compass,
    badge: 'WELCOME',
    title: 'Welcome to MUSAFIR',
    description:
      'Plan your entire winter trip in minutes — from picking snowy destinations to AI itineraries, live weather checks, smart packing lists, and route maps.',
    tip: 'Use the Quick Demo Account on the Sign In page to explore right away.',
  },
  {
    icon: CalendarPlus,
    badge: 'STEP 1',
    title: 'Create Your Trip',
    description:
      'Click "Start Planning" or "Create Trip", choose your destination, travel dates, number of travellers, and budget. Everything stays organized inside your Trip Workspace.',
    tip: 'You can track group budgets, expenses, and invite travel buddies inside each trip.',
  },
  {
    icon: CloudSnow,
    badge: 'STEP 2',
    title: 'Check Weather & Smart Packing',
    description:
      'View 7-day Open-Meteo forecasts, check weather suitability for outdoor plans, run "What-If" snow/storm simulations, and auto-generate your packing checklist.',
    tip: 'If weather shifts, use AI Itinerary Replanning to swap outdoor slots with indoor backups.',
  },
  {
    icon: MapPin,
    badge: 'STEP 3',
    title: 'Explore Route Map & Nearby Spots',
    description:
      'Open any trip to see the interactive OpenStreetMap route with tourist attraction markers and per-leg distances calculated automatically.',
    tip: 'Tap any marker on the map to view attraction details and category.',
  },
  {
    icon: MessageCircle,
    badge: 'STEP 4',
    title: 'Ask the AI Travel Assistant',
    description:
      'Click the floating "MUSAFIR" chat button anytime to ask about ANY destination, get day-by-day plans, budget tips, or download your plan as a PDF.',
    tip: 'Try asking: "Plan a 4-day winter trip to Shimla under ₹20,000."',
  },
];

export function QuickStartGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      const seen = localStorage.getItem(STORAGE_KEY);
      if (!seen) {
        const timer = setTimeout(() => setIsOpen(true), 700);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
    return undefined;
  }, []);

  const closeGuide = () => {
    setIsOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const openGuide = () => {
    setStep(0);
    setIsOpen(true);
  };

  const current = GUIDE_STEPS[step];
  const Icon = current.icon;
  const isLast = step === GUIDE_STEPS.length - 1;

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={openGuide}
          aria-label="Open Quick Start Guide"
          style={{
            position: 'fixed',
            bottom: '22px',
            left: '22px',
            zIndex: 9990,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 16px',
            borderRadius: '999px',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            background: 'rgba(11, 23, 42, 0.88)',
            backdropFilter: 'blur(12px)',
            color: '#e0f2fe',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(2, 6, 23, 0.55), 0 0 18px rgba(56, 189, 248, 0.16)',
            transition: 'transform 0.18s ease, box-shadow 0.18s ease',
          }}
        >
          <HelpCircle size={16} color="#38bdf8" />
          <span>Quick Guide</span>
        </button>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="MUSAFIR Quick Start Guide"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            background: 'rgba(2, 6, 23, 0.72)',
            backdropFilter: 'blur(8px)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeGuide();
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '500px',
              borderRadius: '24px',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              background:
                'linear-gradient(155deg, rgba(15, 29, 54, 0.96) 0%, rgba(9, 17, 34, 0.98) 100%)',
              boxShadow:
                '0 28px 60px rgba(0, 0, 0, 0.65), 0 0 40px rgba(56, 189, 248, 0.12)',
              padding: '28px',
              color: '#f1f5f9',
              fontFamily: 'inherit',
            }}
          >
            <button
              type="button"
              onClick={closeGuide}
              aria-label="Close guide"
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.12)',
                background: 'rgba(255,255,255,0.06)',
                color: '#cbd5e1',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                color: '#7dd3fc',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                marginBottom: '18px',
              }}
            >
              <Sparkles size={13} />
              <span>
                {current.badge} • {step + 1} / {GUIDE_STEPS.length}
              </span>
            </div>

            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '16px',
                background:
                  'linear-gradient(135deg, rgba(56, 189, 248, 0.25) 0%, rgba(14, 165, 233, 0.12) 100%)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
                boxShadow: '0 0 24px rgba(56, 189, 248, 0.2)',
              }}
            >
              <Icon size={26} color="#7dd3fc" />
            </div>

            <h2
              style={{
                margin: '0 0 10px',
                fontSize: '23px',
                fontWeight: 700,
                color: '#ffffff',
                lineHeight: 1.25,
              }}
            >
              {current.title}
            </h2>

            <p
              style={{
                margin: '0 0 18px',
                fontSize: '14.5px',
                lineHeight: 1.6,
                color: '#cbd5e1',
              }}
            >
              {current.description}
            </p>

            <div
              style={{
                marginBottom: '22px',
                padding: '12px 14px',
                borderRadius: '14px',
                background: 'rgba(56, 189, 248, 0.08)',
                border: '1px solid rgba(56, 189, 248, 0.22)',
                fontSize: '12.5px',
                lineHeight: 1.5,
                color: '#bae6fd',
              }}
            >
              <strong style={{ color: '#7dd3fc', fontWeight: 700 }}>Tip: </strong>
              {current.tip}
            </div>

            <div style={{ display: 'flex', gap: '6px', marginBottom: '22px' }}>
              {GUIDE_STEPS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStep(idx)}
                  aria-label={`Go to step ${idx + 1}`}
                  style={{
                    flex: 1,
                    height: '6px',
                    borderRadius: '999px',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    background:
                      idx === step
                        ? 'linear-gradient(90deg, #38bdf8, #0ea5e9)'
                        : idx < step
                        ? 'rgba(56, 189, 248, 0.4)'
                        : 'rgba(255, 255, 255, 0.14)',
                    transition: 'background 0.2s ease',
                  }}
                />
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <button
                type="button"
                onClick={closeGuide}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  padding: '6px 4px',
                }}
              >
                Skip tour
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 16px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      background: 'rgba(255, 255, 255, 0.06)',
                      color: '#e2e8f0',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <ArrowLeft size={14} />
                    Back
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => (isLast ? closeGuide() : setStep((s) => s + 1))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '10px 20px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                    color: '#041226',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 6px 20px rgba(14, 165, 233, 0.35)',
                  }}
                >
                  {isLast ? 'Start Exploring' : 'Next'}
                  {!isLast && <ArrowRight size={14} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
