'use client';

import { APP_URLS, useRequireAuth } from '@upllyft-b2b/api-client';
import { isPlatformAdmin } from '@upllyft-b2b/types';
import { ArrowLeft, Building2, LayoutDashboard } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import Image from '@/components/app-image';
import { SignOutButton } from '@/components/sign-out-button';
import { DashboardSkeleton } from '@/components/skeletons';

const items = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { label: 'Organisations', href: '/admin/organisations', icon: Building2 },
];

/**
 * Platform console for Upllyft staff (ADMIN / SUPERADMIN). Same fixed w-60
 * sidebar recipe as the platform's /admin, limited to what this app manages:
 * reviewing and onboarding organisations.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isReady } = useRequireAuth();
  const router = useRouter();
  const pathname = usePathname();
  const admin = isPlatformAdmin(user?.role);

  useEffect(() => {
    if (isReady && !admin) router.replace('/');
  }, [isReady, admin, router]);

  if (!isReady || !admin) return <DashboardSkeleton />;

  // Longest matching prefix wins.
  const activeHref = items
    .filter(
      (i) =>
        pathname === i.href ||
        (i.href !== '/admin' && pathname.startsWith(`${i.href}/`)),
    )
    .reduce<string | null>(
      (best, i) => (!best || i.href.length > best.length ? i.href : best),
      null,
    );

  return (
    <div className="min-h-screen flex bg-gray-50/50">
      <aside className="hidden md:flex w-60 bg-white border-r border-gray-100 flex-col fixed inset-y-0 left-0 z-40">
        <div className="p-4 border-b border-gray-100">
          <Link href="/admin" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="Upllyft"
              className="h-8 w-auto"
              width={59}
              height={32}
              priority
            />
          </Link>
          <p className="mt-1 text-xs text-gray-500">Admin console</p>
        </div>
        <nav
          className="flex-1 px-2 py-3 space-y-1 overflow-y-auto"
          aria-label="Admin"
        >
          {items.map((item) => {
            const active = item.href === activeHref;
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
        <div className="p-3 border-t border-gray-100 space-y-1">
          {APP_URLS.main && (
            <a
              href={`${APP_URLS.main}/admin`}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              <span>Full admin on Upllyft</span>
            </a>
          )}
          <SignOutButton />
        </div>
      </aside>

      <main className="flex-1 md:ml-60 min-w-0">
        <div className="md:hidden flex items-center gap-3 p-4 bg-white border-b border-gray-100">
          <Image
            src="/logo.png"
            alt="Upllyft"
            className="h-6 w-auto"
            width={44}
            height={24}
          />
          <span className="text-sm font-semibold text-gray-900">
            Admin console
          </span>
          <SignOutButton variant="compact" className="ml-auto" />
        </div>
        <nav
          className="md:hidden flex gap-1 overflow-x-auto bg-white border-b border-gray-100 px-2 py-2"
          aria-label="Admin"
        >
          {items.map((item) => {
            const active = item.href === activeHref;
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
