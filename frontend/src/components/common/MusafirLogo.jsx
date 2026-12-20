export function MusafirLogo({ size = 40, showSub = true, subtitle = 'AI Travel Planner' }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 11 }}>
      <style>{`
        @keyframes musafir-glow {
          0%, 100% { box-shadow: 0 4px 16px rgba(56, 189, 248, 0.3), 0 0 0 1px rgba(125, 211, 252, 0.35); }
          50% { box-shadow: 0 6px 22px rgba(56, 189, 248, 0.52), 0 0 0 1.5px rgba(250, 204, 21, 0.45); }
        }
        .musafir-logo-img-wrap {
          animation: musafir-glow 4s ease-in-out infinite;
          transition: transform 0.25s ease;
        }
        .musafir-logo-img-wrap:hover {
          transform: scale(1.07);
        }
      `}</style>

      <div
        className="musafir-logo-img-wrap"
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          overflow: 'hidden',
          flexShrink: 0,
          background: '#0a192f',
        }}
      >
        <img
          src="/musafir-logo.jpg"
          alt="MUSAFIR Logo"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>

      <div style={{ lineHeight: 1.1 }}>
        <div
          style={{
            fontSize: '1.1rem',
            fontWeight: 800,
            letterSpacing: '0.1em',
            background: 'linear-gradient(90deg, #ffffff 0%, #bae6fd 65%, #38bdf8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          MUSAFIR
        </div>
        {showSub && (
          <div
            style={{
              fontSize: '0.66rem',
              fontWeight: 600,
              letterSpacing: '0.06em',
              color: 'rgba(186, 230, 253, 0.85)',
              marginTop: 2,
              textTransform: 'uppercase',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
