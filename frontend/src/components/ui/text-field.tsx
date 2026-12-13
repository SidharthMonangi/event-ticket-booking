import { useId, type InputHTMLAttributes } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

/** A labelled input. Its error is announced with the field (aria-describedby + aria-invalid). */
export function TextField({ label, error, hint, id, className = '', ...input }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={`block w-full rounded-lg border bg-surface px-3 py-2.5 text-sm text-ink shadow-xs transition outline-none placeholder:text-ink-muted/70 focus:ring-4 ${
          error
            ? 'border-danger focus:border-danger focus:ring-danger/15'
            : 'border-line focus:border-brand focus:ring-brand/15'
        }`}
        {...input}
      />
      {message && (
        <p id={messageId} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-ink-muted'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
