import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * D. Tab Pill Glide Animation
 * Gliding background pill with spring-driven stretch feel across tabs.
 */
export function TabPillGlide({
  tabs = [],
  activeValue,
  onChange,
  layoutGroupId,
  className = '',
  dark = false,
}) {
  const autoId = useId();
  const groupId = layoutGroupId || `pill-${autoId}`;
  const prefersReduced = useReducedMotion();

  return (
    <div
      role="tablist"
      className={className}
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 4,
        padding: 5,
        borderRadius: 'var(--radius-md)',
        background: dark ? 'rgba(12, 27, 45, 0.55)' : 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        border: dark
          ? '1px solid rgba(255, 255, 255, 0.16)'
          : '1px solid var(--glass-border)',
        boxShadow: 'var(--shadow-xs)',
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === activeValue;
        const Icon = tab.icon;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.value)}
            style={{
              position: 'relative',
              padding: '7px 14px',
              border: 'none',
              background: 'transparent',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: isActive ? 700 : 600,
              color: isActive
                ? '#FFFFFF'
                : dark
                ? '#CBE0F5'
                : 'var(--color-text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              transition: 'color 0.16s ease',
              zIndex: 1,
            }}
          >
            {isActive && (
              <motion.span
                layoutId={groupId}
                transition={
                  prefersReduced
                    ? { duration: 0.01 }
                    : {
                        type: 'spring',
                        stiffness: 420,
                        damping: 30,
                        mass: 0.75,
                      }
                }
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 'var(--radius-sm)',
                  background: dark
                    ? 'linear-gradient(135deg, #38BDF8 0%, #2563EB 100%)'
                    : 'linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)',
                  boxShadow: '0 4px 14px rgba(14, 165, 233, 0.34)',
                  zIndex: -1,
                }}
              />
            )}
            {Icon && <Icon size={15} />}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                style={{
                  fontSize: '0.72rem',
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: isActive
                    ? 'rgba(255,255,255,0.2)'
                    : 'rgba(101, 169, 216, 0.16)',
                }}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
