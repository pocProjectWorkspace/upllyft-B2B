'use client';

import { ErrorState } from '@/components/error-state';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-10 flex justify-center">
      <ErrorState
        title="The admin console hit an error"
        error={error}
        onRetry={reset}
        homeHref="/admin"
        homeLabel="Back to dashboard"
      />
    </div>
  );
}
