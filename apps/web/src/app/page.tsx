'use client';

import { HUB_FALLBACK_HREF, useRequireAuth } from '@upllyft-b2b/api-client';
import { isPlatformAdmin } from '@upllyft-b2b/types';
import { ArrowRight, Building2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { OrgStatusBadge } from '@/components/status-badge';
import { SignOutButton } from '@/components/sign-out-button';
import { AuthCardSkeleton } from '@/components/skeletons';
import { useMyOrganizations } from '@/hooks/use-organizations';
import { reachableOrganisations } from '@/lib/access';
import { humanize } from '@/lib/format';

/**
 * The "my organisation" resolver. Asks `GET /organizations/my` and forwards:
 *
 *   one org   → straight into its workspace (/org/<slug>)
 *   several   → a small picker (a group with more than one account)
 *   none      → an honest empty state, not a dead redirect
 *   platform admin → the admin console
 */
export default function HomePage() {
  const { isReady, user } = useRequireAuth();
  const router = useRouter();
  const orgs = useMyOrganizations({ enabled: isReady });
  const admin = isPlatformAdmin(user?.role);

  // Org memberships plus site-only memberships from /auth/me (platform PR #93).
  // Members of an org that is still being set up are sent to its wizard by OrgProtect.
  const active = useMemo(
    () => reachableOrganisations(orgs.data, user),
    [orgs.data, user],
  );

  useEffect(() => {
    if (!isReady) return;
    if (admin) router.replace('/admin');
    else if (orgs.isSuccess && active.length === 1) {
      router.replace(`/org/${active[0].slug}`);
    }
  }, [isReady, admin, orgs.isSuccess, active, router]);

  if (
    !isReady ||
    admin ||
    orgs.isPending ||
    (orgs.isSuccess && active.length === 1)
  ) {
    return <AuthCardSkeleton />;
  }

  if (orgs.isError) {
    return (
      <Centered>
        <ErrorState
          description="We couldn’t load your organisation. Please try again in a moment."
          error={orgs.error}
          onRetry={() => orgs.refetch()}
        />
      </Centered>
    );
  }

  if (active.length === 0) {
    return (
      <Centered>
        <EmptyState
          icon={Building2}
          title="You’re not part of an organisation yet"
          description="If your nursery, school or clinic has invited you, accept the invitation from your email and you’ll appear here. Otherwise, ask whoever runs your setting to add you."
          className="max-w-lg w-full"
          action={
            <>
              <Link
                href="/invitations"
                className="inline-flex items-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 text-white text-sm font-semibold shadow-md hover:from-teal-600 hover:to-teal-700 hover:shadow-lg transition-all"
              >
                Check my invitations
              </Link>
              <a
                href={HUB_FALLBACK_HREF}
                className="inline-flex items-center px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:border-teal-300 transition-colors"
              >
                Go to Upllyft
              </a>
            </>
          }
        />
      </Centered>
    );
  }

  // More than one — let them choose.
  return (
    <div className="min-h-screen bg-gray-50/50 py-12 px-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            Your organisations
          </h1>
          <SignOutButton variant="compact" />
        </div>
        <p className="text-sm text-gray-500 mt-1.5 mb-6">
          Choose one to open its workspace.
        </p>
        <ul className="space-y-2">
          {active.map((m) => (
            <li key={m.slug}>
              <Link
                href={`/org/${m.slug}`}
                className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 p-4 hover:border-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 transition-colors"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-semibold shrink-0"
                  style={{ background: m.primaryColor || '#0d9488' }}
                >
                  {m.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{m.name}</p>
                  <p className="text-xs text-gray-500">
                    {m.via === 'organisation'
                      ? m.role === 'ADMIN'
                        ? 'Administrator'
                        : 'Member'
                      : `Site staff · ${humanize(m.role)}`}
                  </p>
                </div>
                {m.status && m.status !== 'ACTIVE' && (
                  <OrgStatusBadge status={m.status} />
                )}
                <ArrowRight
                  className="w-4 h-4 text-gray-400"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-gray-50/50 flex items-center justify-center px-4">
      <div className="absolute top-4 right-4">
        <SignOutButton variant="compact" />
      </div>
      {children}
    </div>
  );
}
