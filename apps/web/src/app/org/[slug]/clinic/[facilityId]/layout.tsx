'use client';

import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  clinicNavItems,
  isClinicNavActive,
} from '@/components/clinic/clinic-nav';
import { ErrorState } from '@/components/error-state';
import { DashboardSkeleton } from '@/components/skeletons';
import { useClinicAccess } from '@/hooks/use-clinic-access';

/**
 * Clinic workspace for one CLINIC facility: the platform's `/clinic` section
 * (sticky w-60 sidebar + `p-6` content) nested inside the organisation shell.
 * The facility is explicit in the URL, so every request carries it instead of
 * relying on the JWT's single clinicId.
 */
export default function ClinicLayout({ children }: { children: ReactNode }) {
  const { slug, facilityId } = useParams<{
    slug: string;
    facilityId: string;
  }>();
  const pathname = usePathname();
  const router = useRouter();
  const access = useClinicAccess(slug, facilityId);

  useEffect(() => {
    if (access.isResolved && access.facility.isSuccess && !access.isClinic) {
      router.replace(`/org/${slug}/facilities/${facilityId}`);
    }
  }, [
    access.isResolved,
    access.facility.isSuccess,
    access.isClinic,
    router,
    slug,
    facilityId,
  ]);

  if (access.facility.isError) {
    return (
      <div className="py-10 flex justify-center">
        <ErrorState
          title="We couldn’t open this clinic"
          description="It may not exist, or you may not be a member of it."
          error={access.facility.error}
          onRetry={() => access.facility.refetch()}
          homeHref={`/org/${slug}/facilities`}
          homeLabel="Back to facilities"
        />
      </div>
    );
  }

  if (!access.isResolved || !access.isClinic) return <DashboardSkeleton bare />;

  const items = clinicNavItems(slug, facilityId).filter(
    (i) => !i.adminOnly || access.canManageClinic,
  );
  const facilityName = access.facility.data?.name ?? 'Clinic';

  return (
    <div className="-mx-4 sm:-mx-6 -my-6 flex flex-col min-h-[calc(100vh-4rem)]">
      {/* Clinic header strip: which site this is, and the way back. */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3 bg-white border-b border-gray-100">
        <Link
          href={`/org/${slug}/facilities/${facilityId}`}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {facilityName}
        </Link>
        <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
          Clinic workspace
        </span>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden lg:flex w-60 bg-white border-r border-gray-100 flex-col sticky top-0 self-start min-h-[calc(100vh-7rem)]">
          <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Clinic">
            {items.map((item) => {
              const active = isClinicNavActive(item, pathname);
              if (item.disabled) {
                return (
                  <div
                    key={item.href}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-300 cursor-not-allowed"
                    title="Coming soon"
                    aria-disabled="true"
                  >
                    <item.icon
                      className="w-5 h-5 flex-shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                    <span className="ml-auto text-[10px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded-full">
                      Soon
                    </span>
                  </div>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                    active
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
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
          <div className="p-4 border-t border-gray-100">
            <div className="text-xs text-gray-400 text-center">
              {access.canManageClinic ? 'Admin Access' : 'Staff Access'}
            </div>
          </div>
        </aside>

        {/* Phones and tablets: pill nav instead of the sidebar. */}
        <div className="flex-1 min-w-0 flex flex-col">
          <nav
            className="lg:hidden flex gap-1 overflow-x-auto bg-white border-b border-gray-100 px-2 py-2 scrollbar-hide"
            aria-label="Clinic"
          >
            {items
              .filter((i) => !i.disabled)
              .map((item) => {
                const active = isClinicNavActive(item, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium ${
                      active
                        ? 'bg-teal-50 text-teal-700'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
          </nav>
          <main className="flex-1 p-6 min-w-0 overflow-y-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}
