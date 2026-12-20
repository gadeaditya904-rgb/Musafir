import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

/**
 * C. Magnetic Button Animation
 * Outer button subtly tracks cursor; inner label shifts slightly more for depth.
 * Automatically disabled on touch devices and reduced-motion preferences.
 */
export function MagneticButton({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  style = {},
  strength = 0.28,
  disabled = false,
  ...props
}) {
  const prefersReduced = useReducedMotion();
  const [isFinePointer, setIsFinePointer] = useState(true);
  const btnRef = useRef(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const labelRawX = useMotionValue(0);
  const labelRawY = useMotionValue(0);

  const springCfg = { stiffness: 280, damping: 20, mass: 0.5 };
  const x = useSpring(rawX, springCfg);
  const y = useSpring(rawY, springCfg);
  const lx = useSpring(labelRawX, springCfg);
  const ly = useSpring(labelRawY, springCfg);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setIsFinePointer(window.matchMedia('(pointer: fine)').matches);
    }
  }, []);

  const enabled = isFinePointer && !prefersReduced && !disabled;

  const handleMouseMove = (e) => {
    if (!enabled || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(Math.max(-9, Math.min(9, dx * strength)));
    rawY.set(Math.max(-7, Math.min(7, dy * strength)));
    // Label moves slightly more than the container
    labelRawX.set(Math.max(-13, Math.min(13, dx * (strength * 1.45))));
    labelRawY.set(Math.max(-10, Math.min(10, dy * (strength * 1.45))));
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    labelRawX.set(0);
    labelRawY.set(0);
  };

  const sizeClass = size === 'sm' ? 'wt-btn-sm' : size === 'lg' ? 'wt-btn-lg' : '';

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileTap={prefersReduced ? {} : { scale: 0.97 }}
      style={{ x, y, ...style }}
      className={`wt-btn wt-btn-${variant} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      <motion.span
        style={{
          x: lx,
          y: ly,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {children}
      </motion.span>
    </motion.button>
  );
}
