import './common.css';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const sizeClass = size === 'sm' ? 'wt-btn-sm' : size === 'lg' ? 'wt-btn-lg' : '';
  return (
    <button
      type={type}
      disabled={disabled}
      className={`wt-btn wt-btn-${variant} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
