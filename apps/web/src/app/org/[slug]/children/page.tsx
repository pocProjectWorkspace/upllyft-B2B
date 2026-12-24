'use client';

import { useQueries } from '@tanstack/react-query';
import type { AffiliationStatus } from '@upllyft-b2b/types';
import { Baby } from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { FilterBar } from '@/components/filter-bar';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { RosterTable, type RosterRow } from '@/components/roster/roster-table';
import { ListSkeleton } from '@/components/skeletons';
import {
  useOrgAccess,
  useOrgFacilities,
  useOrganization,
} from '@/hooks/use-organizations';
import { facilityKeys, getRoster } from '@/lib/api/facilities';
import { pluralize } from '@/lib/format';

type ConsentFilter = '' | 'locked' | 'observe' | 'screen';

/**
 * Every child across the organisation's sites. There is no org-wide roster
 * endpoint, so this fans out one roster query per site and merges the rows.
 * Adding a child happens on the site that enrols them (facility → Children tab).
 */
function ChildrenPage() {
  const { slug } = useParams<{ slug: string }>();
  const params = useSearchParams();
  const { canManage } = useOrgAccess(slug);
  const org = useOrganization(slug);
  const facilities = useOrgFacilities(org.data?.id);

  const [search, setSearch] = useState('');
  const [facilityId, setFacilityId] = useState(params.get('facility') ?? '');
  const [status, setStatus] = useState<AffiliationStatus | ''>(
    (params.get('status') as AffiliationStatus | null) ?? '',
  );
  const [consent, setConsent] = useState<ConsentFilter>('');

  const rosters = useQueries({
    queries: facilities.data.map((f) => ({
      queryKey: facilityKeys.roster(f.id),
      queryFn: () => getRoster(f.id),
    })),
  });
  const isLoading =
    org.isPending || facilities.isPending || rosters.some((q) => q.isPending);
  const failed = rosters.find((q) => q.isError);

  const allRows: RosterRow[] = useMemo(
    () =>
      rosters.flatMap((q, i) =>
        (q.data ?? []).map((r) => ({
          ...r,
          facilityId: facilities.data[i].id,
          facilityName: facilities.data[i].name,
        })),
      ),
    [rosters, facilities.data],
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((r) => {
      if (facilityId && r.facilityId !== facilityId) return false;
      if (status && r.affiliationStatus !== status) return false;
      if (consent === 'locked' && r.consentGranted) return false;
      if (consent === 'observe' && !r.consentGranted) return false;
      if (consent === 'screen' && !r.screeningConsentGranted) return false;
      if (q) {
        const hay =
          `${r.firstName} ${r.guardian?.name ?? ''} ${r.guardian?.email ?? ''} ${r.room?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRows, search, facilityId, status, consent]);

  const pending = allRows.filter(
    (r) => r.affiliationStatus === 'PENDING_CONSENT',
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Children"
        description={
          isLoading
            ? 'Children on your rosters across every site.'
            : `${pluralize(allRows.length, 'child', 'children')} across ${pluralize(facilities.data.length, 'site')}${
                pending ? ` · ${pending} awaiting guardian consent` : ''
              }.`
        }
      />

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search children, guardians, rooms…"
      >
        <NativeSelect
          value={facilityId}
          onChange={(e) => setFacilityId(e.target.value)}
          aria-label="Filter by site"
          className="w-48 py-2"
        >
          <option value="">All sites</option>
          {facilities.data.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          value={status}
          onChange={(e) => setStatus(e.target.value as AffiliationStatus | '')}
          aria-label="Filter by status"
          className="w-44 py-2"
        >
          <option value="">Any status</option>
          <option value="PENDING_CONSENT">Awaiting consent</option>
          <option value="ACTIVE">Active</option>
          <option value="ENDED">Ended</option>
        </NativeSelect>
        <NativeSelect
          value={consent}
          onChange={(e) => setConsent(e.target.value as ConsentFilter)}
          aria-label="Filter by consent"
          className="w-44 py-2"
        >
          <option value="">Any consent</option>
          <option value="locked">Locked (no consent)</option>
          <option value="observe">Can observe</option>
          <option value="screen">Can screen</option>
        </NativeSelect>
      </FilterBar>

      <RosterTable
        rows={rows}
        isLoading={isLoading}
        isError={!!failed}
        error={failed?.error}
        onRetry={() => rosters.forEach((q) => q.refetch())}
        showFacility
        canManage={canManage}
        emptyTitle={
          allRows.length === 0 ? 'No children yet' : 'No children match'
        }
        emptyDescription={
          allRows.length === 0
            ? 'Children are added on the site that enrols them. Open a site and use its Children tab.'
            : 'Try a different search or clear a filter.'
        }
        emptyAction={
          allRows.length === 0 && (
            <Link
              href={`/org/${slug}/facilities`}
              className="inline-flex items-center px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 text-white text-sm font-semibold shadow-md hover:from-teal-600 hover:to-teal-700 hover:shadow-lg transition-all"
            >
              Go to facilities
            </Link>
          )
        }
      />

      {facilities.data.length === 0 && !isLoading && (
        <EmptyState
          icon={Baby}
          title="Add a site first"
          description="Rosters belong to sites. Once you add a nursery, school or clinic you can enrol children there."
          className="hidden"
        />
      )}
    </div>
  );
}

export default function ChildrenPageWithParams() {
  return (
    <Suspense fallback={<ListSkeleton bare />}>
      <ChildrenPage />
    </Suspense>
  );
}
