'use client';

import { useQueries } from '@tanstack/react-query';
import { Skeleton } from '@upllyft-b2b/ui';
import {
  Baby,
  Building2,
  CheckCircle2,
  Circle,
  ShieldAlert,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Image from '@/components/app-image';
import { ErrorState } from '@/components/error-state';
import { FacilityTypeBadge, ComplianceBadge } from '@/components/status-badge';
import {
  useOrgAccess,
  useOrgFacilities,
  useOrganization,
  useOrganizationStats,
} from '@/hooks/use-organizations';
import { facilityKeys, getRoster } from '@/lib/api/facilities';
import { pluralize } from '@/lib/format';

const ROSTER_FANOUT_LIMIT = 12;

export default function OrgOverviewPage() {
  const { slug } = useParams<{ slug: string }>();
  const { canManage } = useOrgAccess(slug);
  const orgQuery = useOrganization(slug);
  const statsQuery = useOrganizationStats(slug);
  const org = orgQuery.data ?? null;
  const facilities = useOrgFacilities(org?.id);

  // Children and pending consents are per facility; there is no org-wide roster
  // endpoint, so fan out over the org's sites (capped for very large groups).
  const rosters = useQueries({
    queries: facilities.data.slice(0, ROSTER_FANOUT_LIMIT).map((f) => ({
      queryKey: facilityKeys.roster(f.id),
      queryFn: () => getRoster(f.id),
      enabled: !!org,
    })),
  });
  const rosterLoading = rosters.some((q) => q.isPending);
  const rosterRows = rosters.flatMap((q) => q.data ?? []);
  const childCount = rosterRows.length;
  const pendingConsent = rosterRows.filter(
    (r) => r.affiliationStatus === 'PENDING_CONSENT',
  ).length;
  const rosterTruncated = facilities.data.length > ROSTER_FANOUT_LIMIT;

  if (orgQuery.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 rounded-2xl" />
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    );
  }

  if (orgQuery.isError || !org) {
    return (
      <div className="py-10 flex justify-center">
        <ErrorState
          title="We couldn’t load this organisation"
          error={orgQuery.error}
          onRetry={() => orgQuery.refetch()}
          homeHref="/"
        />
      </div>
    );
  }

  const staffCount = facilities.data.reduce((n, f) => n + f._count.members, 0);
  const detailsDone = !!(org.description || org.logo);
  const hasFacilities = facilities.data.length > 0;
  const hasStaff = staffCount > 0 || (statsQuery.data?.memberCount ?? 0) > 0;
  const hasChildren = childCount > 0;
  const steps = [detailsDone, hasFacilities, hasStaff, hasChildren];
  const progress = Math.round(
    (steps.filter(Boolean).length / steps.length) * 100,
  );

  const metrics = [
    {
      label: 'Facilities',
      value: facilities.isPending ? null : facilities.data.length,
      hint: 'sites in this organisation',
      href: `/org/${slug}/facilities`,
      icon: Building2,
    },
    {
      label: 'Staff',
      value: facilities.isPending ? null : staffCount,
      hint: 'across all sites',
      href: `/org/${slug}/staff`,
      icon: Users,
    },
    {
      label: 'Children',
      value: rosterLoading ? null : childCount,
      hint: rosterTruncated
        ? `first ${ROSTER_FANOUT_LIMIT} sites`
        : 'on your rosters',
      href: `/org/${slug}/children`,
      icon: Baby,
    },
    {
      label: 'Awaiting consent',
      value: rosterLoading ? null : pendingConsent,
      hint: 'guardians yet to respond',
      href: `/org/${slug}/children?status=PENDING_CONSENT`,
      icon: ShieldAlert,
    },
  ];

  const checklist = [
    {
      label: 'Organisation profile',
      desc: 'Name, description and branding',
      href: `/org/${slug}/settings`,
      done: detailsDone,
      pill: detailsDone ? 'Configured' : 'Set up now',
      adminOnly: true,
    },
    {
      label: 'Facilities',
      desc: 'Add each clinic, nursery or school you run',
      href: `/org/${slug}/facilities`,
      done: hasFacilities,
      pill: hasFacilities
        ? pluralize(facilities.data.length, 'site')
        : 'None yet',
    },
    {
      label: 'Staff',
      desc: 'Invite the people who work at each site',
      href: `/org/${slug}/staff`,
      done: hasStaff,
      pill: hasStaff ? pluralize(staffCount, 'member') : 'Not started',
    },
    {
      label: 'Children',
      desc: 'Add children to a roster and invite their guardians',
      href: `/org/${slug}/children`,
      done: hasChildren,
      pill: hasChildren
        ? pluralize(childCount, 'child', 'children')
        : 'None yet',
    },
  ].filter((row) => !row.adminOnly || canManage);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section
        className="rounded-2xl p-6"
        style={{
          background: 'var(--org-gradient)',
          color: 'var(--org-on-primary)',
        }}
        aria-labelledby="overview-title"
      >
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex items-start gap-4 min-w-0">
            {org.logo ? (
              <div className="w-14 h-14 rounded-xl bg-white overflow-hidden shadow-lg flex-shrink-0">
                <Image
                  src={org.logo}
                  alt=""
                  className="w-full h-full object-cover"
                  width={112}
                  height={112}
                />
              </div>
            ) : null}
            <div className="min-w-0">
              <h1 id="overview-title" className="text-2xl font-bold">
                {org.name}
              </h1>
              <p className="text-sm opacity-90 mt-1 max-w-xl">
                {progress === 100
                  ? 'Your organisation is fully set up. Here is how it looks today.'
                  : 'Let’s get your organisation ready: add your sites, invite staff and bring children onto their rosters.'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold">{progress}%</p>
            <p className="text-xs opacity-80">setup complete</p>
          </div>
        </div>
        <div
          className="mt-4 h-2 rounded-full bg-white/25 overflow-hidden"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-white/90"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      {/* Metric strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <Link
            key={m.label}
            href={m.href}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-[box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            <div className="flex items-start justify-between">
              <div className="p-2 bg-teal-50 rounded-xl text-teal-600">
                <m.icon className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            {m.value === null ? (
              <Skeleton className="mt-3 h-8 w-16 rounded-lg" />
            ) : (
              <p className="mt-3 text-2xl font-bold text-gray-900">{m.value}</p>
            )}
            <p className="text-sm font-medium text-gray-700">{m.label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{m.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Checklist */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Getting set up</h2>
          </div>
          <ul className="divide-y divide-gray-50">
            {checklist.map((row) => (
              <li key={row.label}>
                <Link
                  href={row.href}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:bg-gray-50"
                >
                  {row.done ? (
                    <CheckCircle2
                      className="w-5 h-5 text-teal-600 flex-shrink-0"
                      aria-label="Done"
                    />
                  ) : (
                    <Circle
                      className="w-5 h-5 text-gray-300 flex-shrink-0"
                      aria-label="To do"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {row.label}
                    </p>
                    <p className="text-xs text-gray-500">{row.desc}</p>
                  </div>
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                      row.done
                        ? 'bg-teal-50 text-teal-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {row.pill}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Sites */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Your sites</h2>
            <Link
              href={`/org/${slug}/facilities`}
              className="text-sm font-medium text-teal-700 hover:text-teal-800"
            >
              View all
            </Link>
          </div>
          {facilities.isPending ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : facilities.isError ? (
            <p className="p-6 text-sm text-gray-500">Couldn’t load sites.</p>
          ) : facilities.data.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-gray-500">No sites yet.</p>
              {canManage && (
                <Link
                  href={`/org/${slug}/facilities?new=1`}
                  className="mt-3 inline-flex text-sm font-medium text-teal-700 hover:text-teal-800"
                >
                  Add your first facility
                </Link>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {facilities.data.slice(0, 5).map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/org/${slug}/facilities/${f.id}`}
                    className="flex items-center gap-3 px-6 py-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {f.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {pluralize(f._count.members, 'staff member')} ·{' '}
                        {pluralize(f._count.rooms, 'room')}
                      </p>
                    </div>
                    <FacilityTypeBadge type={f.type} />
                    <ComplianceBadge status={f.complianceStatus} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
