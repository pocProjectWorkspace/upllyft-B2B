'use client';

import { useRequireAuth } from '@upllyft-b2b/api-client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { DashboardSkeleton } from '@/components/skeletons';
import { useOrgAccess } from '@/hooks/use-organizations';
import { isOrgActive, setupPathFor } from '@/lib/access';

interface OrgProtectProps {
  slug: string;
  children: ReactNode;
}

/**
 * Gates the /org/[slug] workspace. Being authenticated is not enough: the user
 * must hold an ACTIVE membership of *this* org, or be platform staff (the API's
 * assertMember lets ADMIN/SUPERADMIN through). This only avoids rendering a shell
 * the user has no data for; the API still enforces every request.
 *
 * Shares its query with the "/" resolver, so arriving from login reuses the
 * membership list that was just fetched.
 *
 * Until a platform admin activates the org, its members only get the setup page
 * (`/org/<slug>/setup`), which shows the wizard, "in review" or "suspended".
 */
export function OrgProtect({ slug, children }: OrgProtectProps) {
  const { isReady } = useRequireAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { membership, hasAccess, isPlatformAdmin, isResolved } =
    useOrgAccess(slug);

  // Org members, site staff and platform admins get in; the API still checks
  // every request. Once memberships have resolved, no access of any kind is a deny.
  const isMember = hasAccess;
  const denied = !isPlatformAdmin && isResolved && !hasAccess;

  const setupPath = setupPathFor(slug);
  const needsSetup =
    !isPlatformAdmin &&
    !!membership &&
    !isOrgActive(membership.organization.status) &&
    pathname !== setupPath;

  useEffect(() => {
    if (!isReady) return;
    if (denied) router.replace('/');
    else if (needsSetup) router.replace(setupPath);
  }, [isReady, denied, needsSetup, setupPath, router]);

  if (!isReady || !isMember || needsSetup) {
    return <DashboardSkeleton bare />;
  }

  return <>{children}</>;
}
