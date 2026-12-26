import { useId } from 'react';

export default function FormField({ label, name, error, as = 'input', hint, children, ...inputProps }) {
  const Control = as;
  const id = useId();
  const messageId = `${id}-msg`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        {...inputProps}
      >
        {children}
      </Control>
      {error ? (
        <small id={messageId} className="error" role="alert">{error}</small>
      ) : (
        hint && <small id={messageId} className="hint">{hint}</small>
      )}
    </div>
  );
}
