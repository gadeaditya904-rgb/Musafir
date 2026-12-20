import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Check, AlertCircle } from 'lucide-react';

/**
 * F. Button-to-Progress Animation
 * Morphs button into a progress bar during async execution, then displays real
 * success or error feedback before returning to idle.
 */
export function ProgressActionButton({
  onAction,
  type = 'button',
  children,
  loadingLabel = 'Processing...',
  successLabel = 'Saved!',
  errorLabel = 'Failed — Try Again',
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  style = {},
}) {
  const prefersReduced = useReducedMotion();
  const [status, setStatus] = useState('idle'); // idle | loading | success | error

  const handleClick = async (e) => {
    if (!onAction) return;
    if (status === 'loading') return;
    setStatus('loading');
    try {
      await onAction(e);
      setStatus('success');
      setTimeout(() => setStatus('idle'), 1400);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 1800);
    }
  };

  const sizeClass = size === 'sm' ? 'wt-btn-sm' : size === 'lg' ? 'wt-btn-lg' : '';

  return (
    <motion.button
      type={type}
      disabled={disabled || status === 'loading'}
      onClick={onAction ? handleClick : undefined}
      layout={!prefersReduced}
      className={`wt-btn wt-btn-${status === 'error' ? 'danger' : variant} ${sizeClass} ${className}`.trim()}
      style={{
        position: 'relative',
        overflow: 'hidden',
        minWidth: status === 'loading' ? 190 : undefined,
        background:
          status === 'success'
            ? 'linear-gradient(135deg, #15803d 0%, #16a34a 100%)'
            : undefined,
        ...style,
      }}
    >
      <AnimatePresence mode="wait">
        {status === 'loading' && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'center' }}
          >
            <span style={{ fontSize: '0.82rem' }}>{loadingLabel}</span>
            <div
              style={{
                width: '100%',
                height: 4,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.28)',
                overflow: 'hidden',
              }}
            >
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
                style={{
                  width: '55%',
                  height: '100%',
                  background: '#FFFFFF',
                  borderRadius: 999,
                }}
              />
            </div>
          </motion.div>
        )}

        {status === 'success' && (
          <motion.span
            key="success"
            initial={prefersReduced ? {} : { scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Check size={16} /> {successLabel}
          </motion.span>
        )}

        {status === 'error' && (
          <motion.span
            key="error"
            initial={prefersReduced ? {} : { scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <AlertCircle size={16} /> {errorLabel}
          </motion.span>
        )}

        {status === 'idle' && (
          <motion.span
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
          >
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
