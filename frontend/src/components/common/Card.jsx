import './common.css';

export function Card({
  children,
  title,
  action,
  interactive = false,
  className = '',
  ...props
}) {
  return (
    <section
      className={`wt-card ${interactive ? 'wt-card-interactive' : ''} ${className}`.trim()}
      {...props}
    >
      {(title || action) && (
        <div className="wt-card-header">
          {title && <h2 className="wt-card-title">{title}</h2>}
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
