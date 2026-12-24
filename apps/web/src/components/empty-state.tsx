import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  /** Primary and secondary calls to action, already rendered (Button, Link). */
  action?: ReactNode;
  className?: string;
}

/**
 * The Upllyft empty-state recipe (white card, teal icon tile, centred copy),
 * made into one component instead of being repeated per page.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`bg-white rounded-2xl border border-gray-100 p-12 text-center ${className}`}
    >
      <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
        <Icon className="w-8 h-8 text-teal-600" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          {action}
        </div>
      )}
    </div>
  );
}
