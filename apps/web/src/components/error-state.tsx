'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@upllyft-b2b/ui';

export interface ErrorStateProps {
  title?: string;
  description?: string;
  /** Shown as a small technical line under the description (message and digest). */
  error?: (Error & { digest?: string }) | null;
  onRetry?: () => void;
  retryLabel?: string;
  homeHref?: string;
  homeLabel?: string;
  /** `card` (default) renders the white bordered card; `inline` renders bare for use inside a panel. */
  variant?: 'card' | 'inline';
  className?: string;
}

/**
 * The one error state for pages, route `error.tsx` boundaries and failed queries.
 * Same card recipe as the empty state, red icon tile, and a retry that re-runs the
 * failing query or re-renders the segment.
 */
export function ErrorState({
  title = 'We could not load this',
  description = 'Something went wrong while fetching your data. Please try again.',
  error,
  onRetry,
  retryLabel = 'Try again',
  homeHref,
  homeLabel = 'Back to my organisation',
  variant = 'card',
  className = '',
}: ErrorStateProps) {
  const shell =
    variant === 'card'
      ? 'max-w-md w-full bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center'
      : 'text-center py-10';
  return (
    <div role="alert" className={`${shell} ${className}`}>
      <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
        <AlertTriangle className="w-8 h-8 text-red-500" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mt-2 text-sm text-gray-500">{description}</p>
      {error?.message && (
        <p className="mt-3 text-xs text-gray-400 break-words">
          {error.message}
          {error.digest ? ` · ${error.digest}` : ''}
        </p>
      )}
      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
        {onRetry && (
          <Button variant="primary" onClick={onRetry}>
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            {retryLabel}
          </Button>
        )}
        {homeHref && (
          <Link
            href={homeHref}
            className="inline-flex items-center px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:border-teal-300 transition-colors"
          >
            {homeLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
