import type { ReactNode } from 'react';
import { Label } from '@upllyft-b2b/ui';

export interface FieldProps {
  id: string;
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Label + control + hint/error, in the platform's spacing (`space-y-2`, `text-xs text-red-500`).
 * Used with React Hook Form's `register` on plain inputs; keeps every form reading the same.
 */
export function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
  className = '',
}: FieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`space-y-2 ${className}`}>
      <Label htmlFor={id}>
        {label}
        {required && (
          <span className="text-red-500 ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      <div data-described-by={describedBy}>{children}</div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-500">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-gray-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
