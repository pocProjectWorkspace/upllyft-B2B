'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type {
  AdminOrganization,
  OrgReviewAction,
  OrgStatus,
} from '@upllyft-b2b/types';
import { Button, useToast } from '@upllyft-b2b/ui';
import { Building2, Plus, School } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { CreateOrganizationDialog } from '@/components/admin/create-organization-dialog';
import { OnboardNurseryDialog } from '@/components/admin/onboard-nursery-dialog';
import { ReviewOrganizationDialog } from '@/components/admin/review-organization-dialog';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FilterBar } from '@/components/filter-bar';
import { PageHeader } from '@/components/page-header';
import { ListSkeleton } from '@/components/skeletons';
import { ORG_STATUS, OrgStatusBadge } from '@/components/status-badge';
import {
  useAdminOrganizations,
  useResendOrganizationInvite,
} from '@/hooks/use-admin';
import { ORG_KIND_LABEL } from '@/lib/labels';
import { formatRelative } from '@/lib/format';

const STATUS_ORDER: OrgStatus[] = [
  'IN_REVIEW',
  'SETTING_UP',
  'INVITED',
  'ACTIVE',
  'SUSPENDED',
];

function OrganisationsPage() {
  const params = useSearchParams();
  const { toast } = useToast();
  const orgs = useAdminOrganizations();
  const resend = useResendOrganizationInvite();

  const [search, setSearch] = useState(params.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<OrgStatus | 'ALL'>(
    (STATUS_ORDER as string[]).includes(params.get('status') ?? '')
      ? (params.get('status') as OrgStatus)
      : 'ALL',
  );
  const [showCreate, setShowCreate] = useState(false);
  const [showOnboard, setShowOnboard] = useState(false);
  const [reviewing, setReviewing] = useState<{
    org: AdminOrganization;
    action: OrgReviewAction;
  } | null>(null);

  const counts = useMemo(
    () =>
      (orgs.data ?? []).reduce<Partial<Record<OrgStatus, number>>>((acc, o) => {
        const st = o.status ?? 'ACTIVE';
        acc[st] = (acc[st] ?? 0) + 1;
        return acc;
      }, {}),
    [orgs.data],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (orgs.data ?? []).filter((o) => {
      if (statusFilter !== 'ALL' && (o.status ?? 'ACTIVE') !== statusFilter)
        return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.slug.toLowerCase().includes(q) ||
        (o.admin?.email ?? '').toLowerCase().includes(q)
      );
    });
  }, [orgs.data, search, statusFilter]);

  const handleResend = (org: AdminOrganization) =>
    resend.mutate(org.id, {
      onSuccess: (r) =>
        toast({
          title: 'Invitation re-sent',
          description: r.email,
          variant: 'success',
        }),
      onError: (err) =>
        toast({
          title: getApiErrorMessage(err, 'Could not re-send the invitation'),
          variant: 'destructive',
        }),
    });

  const columns: DataTableColumn<AdminOrganization>[] = [
    {
      key: 'name',
      header: 'Organisation',
      cell: (o) => (
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate">{o.name}</p>
          <p className="text-xs text-gray-400">
            {o.kind ? ORG_KIND_LABEL[o.kind] : ''}
            {o.kind ? ' · ' : ''}
            {o.slug}
          </p>
        </div>
      ),
    },
    {
      key: 'admin',
      header: 'Admin',
      cell: (o) =>
        o.admin ? (
          <div className="min-w-0 text-sm">
            <p className="text-gray-900 truncate">
              {o.admin.name ?? o.admin.email}
            </p>
            {o.admin.name && (
              <p className="text-xs text-gray-400 truncate">{o.admin.email}</p>
            )}
          </div>
        ) : o.pendingAdminInvite ? (
          <div className="min-w-0 text-sm">
            <p className="text-gray-600 truncate">
              {o.pendingAdminInvite.email}
            </p>
            <p className="text-xs text-gray-400">invitation pending</p>
          </div>
        ) : (
          <span className="text-gray-400 text-sm">No admin</span>
        ),
      className: 'hidden md:table-cell',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (o) => (
        <div>
          <OrgStatusBadge status={o.status} />
          {o.status === 'SETTING_UP' && o.reviewNote && (
            <p className="mt-1 text-xs text-amber-700">Changes requested</p>
          )}
          {o.status === 'IN_REVIEW' && o.setupSubmittedAt && (
            <p className="mt-1 text-xs text-gray-400">
              submitted {formatRelative(o.setupSubmittedAt)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      cell: (o) => {
        const status = o.status ?? 'ACTIVE';
        return (
          <div className="flex justify-end gap-2 flex-wrap">
            {status === 'IN_REVIEW' && (
              <>
                <Button
                  size="sm"
                  onClick={() => setReviewing({ org: o, action: 'ACTIVATE' })}
                >
                  Review
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReviewing({ org: o, action: 'SEND_BACK' })}
                >
                  Send back
                </Button>
              </>
            )}
            {status === 'SETTING_UP' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setReviewing({ org: o, action: 'ACTIVATE' })}
              >
                Activate early
              </Button>
            )}
            {status === 'INVITED' && (
              <Button
                size="sm"
                variant="outline"
                disabled={resend.isPending}
                onClick={() => handleResend(o)}
              >
                Re-send invite
              </Button>
            )}
            {status === 'ACTIVE' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setReviewing({ org: o, action: 'SUSPEND' })}
              >
                Suspend
              </Button>
            )}
            {status === 'SUSPENDED' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setReviewing({ org: o, action: 'REACTIVATE' })}
              >
                Reactivate
              </Button>
            )}
            <Link
              href={`/org/${o.slug}`}
              className="inline-flex items-center justify-center rounded-xl border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Open
            </Link>
          </div>
        );
      },
      className: 'text-right',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organisations"
        description="Every organisation on the platform, by lifecycle stage."
        actions={
          <>
            <Button variant="secondary" onClick={() => setShowOnboard(true)}>
              <School className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Onboard nursery
            </Button>
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Create organisation
            </Button>
          </>
        }
      />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, slug or admin…"
      />

      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Filter by status"
      >
        {(['ALL', ...STATUS_ORDER] as const).map((st) => {
          const n = st === 'ALL' ? (orgs.data?.length ?? 0) : (counts[st] ?? 0);
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                active
                  ? 'bg-teal-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {st === 'ALL' ? 'All' : ORG_STATUS[st].label} · {n}
            </button>
          );
        })}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(o) => o.id}
        isLoading={orgs.isPending}
        isError={orgs.isError}
        error={orgs.error}
        onRetry={() => orgs.refetch()}
        caption="Organisations"
        empty={
          <EmptyState
            icon={Building2}
            title={
              orgs.data?.length
                ? 'No organisations match'
                : 'No organisations yet'
            }
            description={
              orgs.data?.length
                ? 'Try another search or status.'
                : 'Create one and invite its admin, or onboard a nursery with its first site.'
            }
            action={
              !orgs.data?.length && (
                <Button onClick={() => setShowCreate(true)}>
                  Create organisation
                </Button>
              )
            }
          />
        }
      />

      <CreateOrganizationDialog
        open={showCreate}
        onOpenChange={setShowCreate}
      />
      <OnboardNurseryDialog open={showOnboard} onOpenChange={setShowOnboard} />
      <ReviewOrganizationDialog
        target={reviewing}
        onClose={() => setReviewing(null)}
      />
    </div>
  );
}

export default function OrganisationsPageWithParams() {
  return (
    <Suspense fallback={<ListSkeleton bare />}>
      <OrganisationsPage />
    </Suspense>
  );
}
