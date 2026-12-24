'use client';

import { Building2 } from 'lucide-react';
import { useRequireAuth } from '@upllyft-b2b/api-client';
import { EmptyState } from '@/components/empty-state';
import { SignOutButton } from '@/components/sign-out-button';
import { AuthCardSkeleton } from '@/components/skeletons';

/**
 * Placeholder home until the organisation resolver lands (plan step S5):
 * signed-in users see where they are, signed-out users are redirected by
 * `useRequireAuth` (and, earlier, by the edge gate in `proxy.ts`).
 */
export default function HomePage() {
  const { isReady, user } = useRequireAuth();
  if (!isReady) return <AuthCardSkeleton />;

  return (
    <div className="relative min-h-screen bg-gray-50/50 flex items-center justify-center px-4">
      <div className="absolute top-4 right-4">
        <SignOutButton variant="compact" />
      </div>
      <EmptyState
        icon={Building2}
        title={`Welcome, ${user?.name ?? user?.email}`}
        description="Your organisation workspace is being set up. Check back shortly."
        className="max-w-lg w-full"
      />
    </div>
  );
}
