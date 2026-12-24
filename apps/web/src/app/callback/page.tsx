'use client';

import { setAuthToken, setRefreshToken } from '@upllyft-b2b/api-client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { AuthCardSkeleton } from '@/components/skeletons';

/**
 * Where Google OAuth lands with `?accessToken=&refreshToken=`. Stores the pair and
 * reloads so AuthProvider re-initialises from the cookies.
 */
function CallbackContent() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');

    if (accessToken && refreshToken) {
      setAuthToken(accessToken);
      setRefreshToken(refreshToken);
      window.location.href = '/';
    } else {
      window.location.href = '/login?error=auth_failed';
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 text-gray-600">
      <p className="text-sm font-medium" aria-live="polite">
        Finishing your sign-in…
      </p>
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <CallbackContent />
    </Suspense>
  );
}
