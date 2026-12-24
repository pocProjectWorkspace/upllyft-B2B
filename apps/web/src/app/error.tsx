'use client';

import { ErrorState } from '@/components/error-state';

/**
 * Root error boundary. Catches render/data errors from any route that does not
 * have a closer `error.tsx`, and offers a retry (Next re-renders the segment).
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 px-4">
      <ErrorState
        title="Something went wrong"
        description="The page hit an unexpected error. Try again, and if it keeps happening let the Upllyft team know."
        error={error}
        onRetry={reset}
        homeHref="/"
      />
    </div>
  );
}
