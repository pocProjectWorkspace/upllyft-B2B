'use client';

import type { FacilitySummary } from '@upllyft-b2b/types';
import { Button } from '@upllyft-b2b/ui';
import { Building2, Plus } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FacilityFormDialog } from '@/components/facilities/facility-form-dialog';
import { FilterBar } from '@/components/filter-bar';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { ListSkeleton } from '@/components/skeletons';
import { ComplianceBadge, FacilityTypeBadge } from '@/components/status-badge';
import {
  useOrgAccess,
  useOrgFacilities,
  useOrganization,
} from '@/hooks/use-organizations';
import { EMIRATE_LABEL } from '@/lib/labels';
import { pluralize } from '@/lib/format';

function FacilitiesPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canManage } = useOrgAccess(slug);
  const org = useOrganization(slug);
  const facilities = useOrgFacilities(org.data?.id);

  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [creating, setCreating] = useState(searchParams.get('new') === '1');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return facilities.data.filter(
      (f) =>
        (!type || f.type === type) && (!q || f.name.toLowerCase().includes(q)),
    );
  }, [facilities.data, search, type]);

  const columns: DataTableColumn<FacilitySummary>[] = [
    {
      key: 'name',
      header: 'Site',
      cell: (f) => (
        <Link
          href={`/org/${slug}/facilities/${f.id}`}
          className="font-medium text-gray-900 hover:text-teal-700"
        >
          {f.name}
        </Link>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      cell: (f) => <FacilityTypeBadge type={f.type} />,
    },
    {
      key: 'licence',
      header: 'Licence',
      cell: (f) => (
        <span className="text-gray-700">
          {f.licenseAuthority ?? <span className="text-gray-400">—</span>}
          {f.emirate ? (
            <span className="text-gray-400"> · {EMIRATE_LABEL[f.emirate]}</span>
          ) : null}
        </span>
      ),
      className: 'hidden md:table-cell',
    },
    {
      key: 'compliance',
      header: 'Compliance',
      cell: (f) => <ComplianceBadge status={f.complianceStatus} />,
    },
    {
      key: 'counts',
      header: 'Staff · Rooms',
      cell: (f) => (
        <span className="text-gray-700">
          {f._count.members} · {f._count.rooms}
        </span>
      ),
      className: 'hidden sm:table-cell',
    },
  ];

  const isLoading = org.isPending || facilities.isPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Facilities"
        description="Every clinic, nursery and school your organisation runs."
        actions={
          canManage && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Add site
            </Button>
          )
        }
      />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search sites…"
      >
        <NativeSelect
          value={type}
          onChange={(e) => setType(e.target.value)}
          aria-label="Filter by type"
          className="w-40 py-2"
        >
          <option value="">All types</option>
          <option value="NURSERY">Nurseries</option>
          <option value="SCHOOL">Schools</option>
          <option value="CLINIC">Clinics</option>
        </NativeSelect>
      </FilterBar>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(f) => f.id}
        isLoading={isLoading}
        isError={facilities.isError || org.isError}
        error={facilities.error ?? org.error}
        onRetry={() => {
          facilities.refetch();
          org.refetch();
        }}
        onRowClick={(f) => router.push(`/org/${slug}/facilities/${f.id}`)}
        caption="Facilities"
        empty={
          facilities.data.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No sites yet"
              description="Add each clinic, nursery or school your organisation runs. Staff, rooms and children attach to a site."
              action={
                canManage && (
                  <Button onClick={() => setCreating(true)}>
                    Add your first site
                  </Button>
                )
              }
            />
          ) : (
            <EmptyState
              icon={Building2}
              title="No sites match"
              description="Try a different search or type."
            />
          )
        }
      />

      <p className="text-xs text-gray-400">
        {pluralize(facilities.data.length, 'site')} in total.
      </p>

      {org.data && (
        <FacilityFormDialog
          mode="create"
          organizationId={org.data.id}
          allowClinic={canManage}
          open={creating}
          onOpenChange={setCreating}
          onCreated={(id) => router.push(`/org/${slug}/facilities/${id}`)}
        />
      )}
    </div>
  );
}

export default function FacilitiesPageWithParams() {
  return (
    <Suspense fallback={<ListSkeleton bare />}>
      <FacilitiesPage />
    </Suspense>
  );
}
