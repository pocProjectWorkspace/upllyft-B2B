'use client';

export interface StepperProps {
  steps: readonly string[];
  current: number;
  /** Steps the user may jump to (defaults to all). */
  onSelect?: (index: number) => void;
  /** Indices already completed; shown with a tick-coloured pill. */
  completed?: number[];
  label?: string;
}

/** Pill stepper from the platform's setup wizard: clickable, `aria-current="step"` on the active one. */
export function Stepper({
  steps,
  current,
  onSelect,
  completed = [],
  label = 'Steps',
}: StepperProps) {
  return (
    <ol className="flex flex-wrap gap-2" aria-label={label}>
      {steps.map((step, i) => {
        const active = i === current;
        const done = completed.includes(i);
        const content = (
          <>
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                active
                  ? 'bg-white/25'
                  : done
                    ? 'bg-teal-100 text-teal-700'
                    : 'bg-gray-100'
              }`}
            >
              {i + 1}
            </span>
            {step}
          </>
        );
        const className = `inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 ${
          active
            ? 'bg-teal-600 text-white'
            : 'bg-white text-gray-600 hover:bg-teal-50'
        }`;
        return (
          <li key={step}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? 'step' : undefined}
                className={className}
              >
                {content}
              </button>
            ) : (
              <span
                aria-current={active ? 'step' : undefined}
                className={className}
              >
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
