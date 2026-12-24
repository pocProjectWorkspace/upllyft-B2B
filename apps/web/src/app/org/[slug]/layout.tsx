'use client';

import { APP_URLS } from '@upllyft-b2b/api-client';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import Image from '@/components/app-image';
import { OrgProtect } from '@/components/org/org-protect';
import { isNavItemActive, orgNavItems } from '@/components/org/org-nav';
import { orgThemeVars } from '@/components/org/org-theme';
import { SignOutButton } from '@/components/sign-out-button';
import { useOrgAccess, useOrganization } from '@/hooks/use-organizations';
import { setupPathFor } from '@/lib/access';
import type { Organization } from '@upllyft-b2b/types';

/**
 * The organisation workspace shell: desktop sidebar (org-coloured via CSS
 * variables), mobile header + pill nav, content column. Same recipe as the
 * platform's /org/[slug] layout. The setup wizard renders without the sidebar
 * because the org is not live yet.
 */
export default function OrgLayout({ children }: { children: ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const pathname = usePathname();
  const { canManage, isPlatformAdmin } = useOrgAccess(slug);
  // Same cache entry as the overview page: the org is fetched once per workspace.
  const { data: org = null } = useOrganization(slug);

  const items = orgNavItems(slug).filter(
    (item) => !item.adminOnly || canManage,
  );
  const backHref = isPlatformAdmin ? '/admin' : APP_URLS.main || null;

  if (pathname === setupPathFor(slug)) {
    return (
      <OrgProtect slug={slug}>
        <div className="min-h-screen bg-gray-50/50" style={orgThemeVars(org)}>
          {children}
        </div>
      </OrgProtect>
    );
  }

  return (
    <OrgProtect slug={slug}>
      <div
        className="min-h-screen flex bg-gray-50/50"
        style={orgThemeVars(org)}
      >
        {/* Sidebar */}
        <aside className="hidden md:flex w-64 bg-white border-r border-gray-100 flex-col fixed inset-y-0 left-0 z-40">
          <div className="p-4 border-b border-gray-100">
            <Link href={`/org/${slug}`} className="flex items-center gap-3">
              <OrgBrand org={org} size="md" />
              <span className="font-semibold text-gray-900 truncate">
                {org?.name || 'Organisation'}
              </span>
            </Link>
          </div>

          <nav
            className="flex-1 px-2 py-3 space-y-1 overflow-y-auto"
            aria-label="Workspace"
          >
            {items.map((item) => {
              const active = isNavItemActive(item, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                    active
                      ? ''
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--org-primary-soft)',
                          color: 'var(--org-primary)',
                        }
                      : undefined
                  }
                >
                  <item.icon
                    className="w-5 h-5 flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-gray-100 space-y-1">
            {backHref && (
              <a
                href={backHref}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft
                  className="w-5 h-5 flex-shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {isPlatformAdmin ? 'Admin console' : 'Back to Upllyft'}
                </span>
              </a>
            )}
            <SignOutButton />
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 md:ml-64 min-w-0">
          {/* Mobile header */}
          <div className="md:hidden flex items-center gap-3 p-4 bg-white border-b border-gray-100">
            <Link
              href={`/org/${slug}`}
              className="flex items-center gap-2 min-w-0"
            >
              <OrgBrand org={org} size="sm" />
              <span className="font-semibold text-gray-900 text-sm truncate">
                {org?.name || 'Organisation'}
              </span>
            </Link>
            <SignOutButton variant="compact" className="ml-auto" />
          </div>
          {/* The sidebar is desktop-only; without this a phone has no way to move between sections. */}
          <nav
            className="md:hidden flex gap-1 overflow-x-auto bg-white border-b border-gray-100 px-2 py-2 scrollbar-hide"
            aria-label="Workspace"
          >
            {items.map((item) => {
              const active = isNavItemActive(item, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium ${
                    active ? '' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--org-primary-soft)',
                          color: 'var(--org-primary)',
                        }
                      : undefined
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">{children}</div>
        </main>
      </div>
    </OrgProtect>
  );
}

/** Logo or initial tile for the sidebar and mobile header. */
function OrgBrand({
  org,
  size,
}: {
  org: Organization | null;
  size: 'sm' | 'md';
}) {
  const dim = size === 'md' ? 'w-8 h-8 rounded-lg' : 'w-6 h-6 rounded';
  if (org?.logo) {
    return (
      <Image
        src={org.logo}
        alt={org.name}
        className={`${dim} object-cover`}
        width={size === 'md' ? 32 : 24}
        height={size === 'md' ? 32 : 24}
      />
    );
  }
  return (
    <div
      className={`${dim} flex items-center justify-center`}
      style={{ backgroundColor: 'var(--org-primary-soft)' }}
    >
      <span
        className={`font-bold ${size === 'md' ? 'text-sm' : 'text-xs'}`}
        style={{ color: 'var(--org-primary)' }}
      >
        {org?.name?.charAt(0) || 'O'}
      </span>
    </div>
  );
}
