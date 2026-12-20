import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

/**
 * G. Origin-Aware Menu Animation
 * Expands and collapses cleanly from the exact corner of the trigger button.
 */
export function OriginMenu({
  trigger,
  children,
  align = 'right',
  width = 250,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [open]);

  const origin = align === 'left' ? 'top left' : 'top right';

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-block' }}>
      <div
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        style={{ display: 'inline-flex' }}
      >
        {typeof trigger === 'function' ? trigger({ open }) : trigger}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.86, y: -6 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.88, y: -4 }
            }
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            onClick={(e) => {
              if (e.target.closest('[data-menu-close]')) {
                setOpen(false);
              }
            }}
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              [align === 'left' ? 'left' : 'right']: 0,
              width,
              zIndex: 60,
              transformOrigin: origin,
              background: 'var(--glass-bg-strong)',
              backdropFilter: 'var(--glass-blur)',
              WebkitBackdropFilter: 'var(--glass-blur)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-lg), var(--glass-highlight)',
              padding: 8,
            }}
          >
            {typeof children === 'function'
              ? children({ close: () => setOpen(false) })
              : children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
