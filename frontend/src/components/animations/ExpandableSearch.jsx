import { useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Search, X } from 'lucide-react';

/**
 * H. Expandable Search Animation
 * Starts as a compact search icon button; expands smoothly into an input field
 * while the search icon slides to the leading edge, with clear & collapse actions.
 */
export function ExpandableSearch({
  value,
  onChange,
  placeholder = 'Search...',
  expandedWidth = 280,
  ariaLabel = 'Search',
}) {
  const [expanded, setExpanded] = useState(Boolean(value));
  const inputRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const openSearch = () => {
    setExpanded(true);
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const closeSearch = () => {
    onChange('');
    setExpanded(false);
  };

  return (
    <motion.div
      layout={!prefersReduced}
      animate={{ width: expanded ? expandedWidth : 42 }}
      transition={
        prefersReduced
          ? { duration: 0.01 }
          : { type: 'spring', stiffness: 380, damping: 30 }
      }
      style={{
        height: 42,
        maxWidth: '100%',
        borderRadius: 999,
        background: 'var(--glass-bg-strong)',
        backdropFilter: 'var(--glass-blur)',
        border: '1px solid var(--color-border-strong)',
        boxShadow: 'var(--shadow-xs), var(--glass-highlight)',
        display: 'flex',
        alignItems: 'center',
        padding: expanded ? '0 10px 0 12px' : 0,
        justifyContent: expanded ? 'flex-start' : 'center',
        overflow: 'hidden',
        gap: 8,
      }}
    >
      <motion.button
        type="button"
        layout={!prefersReduced}
        onClick={expanded ? () => inputRef.current?.focus() : openSearch}
        aria-label={ariaLabel}
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          display: 'grid',
          placeItems: 'center',
          color: 'var(--color-heading)',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <Search size={17} />
      </motion.button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.18 }}
            style={{ display: 'flex', alignItems: 'center', flex: 1, gap: 6, minWidth: 0 }}
          >
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              aria-label={ariaLabel}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                width: '100%',
                fontSize: '0.88rem',
                color: 'var(--color-text)',
                minWidth: 0,
              }}
            />
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search text"
                style={{
                  background: 'rgba(101, 169, 216, 0.18)',
                  border: 'none',
                  borderRadius: '50%',
                  width: 20,
                  height: 20,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  color: 'var(--color-heading)',
                  flexShrink: 0,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                }}
              >
                ×
              </button>
            )}
            <button
              type="button"
              onClick={closeSearch}
              aria-label="Collapse search"
              style={{
                background: 'none',
                border: 'none',
                padding: 2,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                color: 'var(--color-text-muted)',
                flexShrink: 0,
              }}
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
