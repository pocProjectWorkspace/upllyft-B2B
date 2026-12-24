'use client';

import { Skeleton } from '@upllyft-b2b/ui';
import { Building2, ClipboardCheck, Mail, ShieldOff } from 'lucide-react';
import Link from 'next/link';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { ORG_STATUS, OrgStatusBadge } from '@/components/status-badge';
import { useAdminOrganizations } from '@/hooks/use-admin';
import { formatRelative } from '@/lib/format';

export default function AdminDashboardPage() {
  const orgs = useAdminOrganizations();
  const list = orgs.data ?? [];
  const count = (status: string) =>
    list.filter((o) => (o.status ?? 'ACTIVE') === status).length;

  const tiles = [
    {
      label: 'Awaiting review',
      value: count('IN_REVIEW'),
      icon: ClipboardCheck,
      href: '/admin/organisations?status=IN_REVIEW',
    },
    {
      label: 'Active organisations',
      value: count('ACTIVE'),
      icon: Building2,
      href: '/admin/organisations?status=ACTIVE',
    },
    {
      label: 'Invited, not yet set up',
      value: count('INVITED'),
      icon: Mail,
      href: '/admin/organisations?status=INVITED',
    },
    {
      label: 'Suspended',
      value: count('SUSPENDED'),
      icon: ShieldOff,
      href: '/admin/organisations?status=SUSPENDED',
    },
  ];

  const inReview = list
    .filter((o) => o.status === 'IN_REVIEW')
    .sort((a, b) =>
      (a.setupSubmittedAt ?? '').localeCompare(b.setupSubmittedAt ?? ''),
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin console"
        description="Organisations on Upllyft: review setups, onboard nurseries, keep accounts in good standing."
      />

      {orgs.isError ? (
        <div className="flex justify-center">
          <ErrorState error={orgs.error} onRetry={() => orgs.refetch()} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {tiles.map((t) => (
              <Link
                key={t.label}
                href={t.href}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-[box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                <div className="p-2 bg-teal-50 rounded-xl text-teal-600 w-fit">
                  <t.icon className="w-5 h-5" aria-hidden="true" />
                </div>
                {orgs.isPending ? (
                  <Skeleton className="mt-3 h-8 w-12 rounded-lg" />
                ) : (
                  <p className="mt-3 text-2xl font-bold text-gray-900">
                    {t.value}
                  </p>
                )}
                <p className="text-sm text-gray-500">{t.label}</p>
              </Link>
            ))}
          </div>

          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">
                Waiting for review
              </h2>
              <Link
                href="/admin/organisations"
                className="text-sm font-medium text-teal-700 hover:text-teal-800"
              >
                All organisations
              </Link>
            </div>
            {orgs.isPending ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 rounded-xl" />
                ))}
              </div>
            ) : inReview.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">
                Nothing waiting. New submissions appear here.
              </p>
            ) : (
              <ul className="divide-y divide-gray-50">
                {inReview.slice(0, 8).map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/admin/organisations?status=IN_REVIEW&q=${encodeURIComponent(o.slug)}`}
                      className="flex items-center gap-4 px-6 py-3 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {o.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {o.admin?.email ??
                            o.pendingAdminInvite?.email ??
                            'No admin'}{' '}
                          · submitted {formatRelative(o.setupSubmittedAt)}
                        </p>
                      </div>
                      <OrgStatusBadge status={o.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="text-xs text-gray-400">
            Statuses:{' '}
            {Object.values(ORG_STATUS)
              .map((s) => s.label)
              .join(' → ')}
            .
          </p>
        </>
      )}
    </div>
  );
}
