'use client';

import { useParams } from 'next/navigation';
import { ErrorState } from '@/components/error-state';

export default function OrgSectionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { slug } = useParams<{ slug: string }>();
  return (
    <div className="py-10 flex justify-center">
      <ErrorState
        title="This section hit an error"
        error={error}
        onRetry={reset}
        homeHref={`/org/${slug}`}
        homeLabel="Back to overview"
      />
    </div>
  );
}
