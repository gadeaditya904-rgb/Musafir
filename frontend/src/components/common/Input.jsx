import './common.css';

export function Input({
  label,
  id,
  error,
  hint,
  required,
  className = '',
  ...props
}) {
  const fieldId = id || props.name;
  return (
    <div className={`wt-field ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="wt-field-label">
          <span>
            {label}
            {required && <span className="wt-field-required">*</span>}
          </span>
        </label>
      )}
      <input
        id={fieldId}
        className={`wt-input ${error ? 'wt-input-error' : ''}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && <span className="wt-field-error">{error}</span>}
      {!error && hint && <span className="wt-field-hint">{hint}</span>}
    </div>
  );
}

export function Select({
  label,
  id,
  error,
  hint,
  required,
  options = [],
  children,
  className = '',
  ...props
}) {
  const fieldId = id || props.name;
  return (
    <div className={`wt-field ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="wt-field-label">
          <span>
            {label}
            {required && <span className="wt-field-required">*</span>}
          </span>
        </label>
      )}
      <select
        id={fieldId}
        className={`wt-select ${error ? 'wt-input-error' : ''}`}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {error && <span className="wt-field-error">{error}</span>}
      {!error && hint && <span className="wt-field-hint">{hint}</span>}
    </div>
  );
}

export function Textarea({
  label,
  id,
  error,
  hint,
  required,
  rows = 3,
  className = '',
  ...props
}) {
  const fieldId = id || props.name;
  return (
    <div className={`wt-field ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="wt-field-label">
          <span>
            {label}
            {required && <span className="wt-field-required">*</span>}
          </span>
        </label>
      )}
      <textarea
        id={fieldId}
        rows={rows}
        className={`wt-textarea ${error ? 'wt-input-error' : ''}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && <span className="wt-field-error">{error}</span>}
      {!error && hint && <span className="wt-field-hint">{hint}</span>}
    </div>
  );
}
