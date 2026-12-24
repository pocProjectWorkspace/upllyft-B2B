'use client';

import { useMemo } from 'react';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApiErrorStatus } from '@upllyft-b2b/api-client';
import type { FacilitySummary, OrgRosterRow } from '@upllyft-b2b/types';
import { facilityKeys, getRoster } from '@/lib/api/facilities';
import { getOrgChildren, orgKeys } from '@/lib/api/organizations';

/**
 * Every child across the organisation's sites.
 *
 * Prefers the org-wide endpoint (`GET /organizations/:slug/children`, platform
 * PR #93). Until that is deployed the API answers 404, so this falls back to one
 * roster request per site and stamps each row with its facility, which is the
 * same row shape.
 */
export function useOrgChildren(slug: string, facilities: FacilitySummary[]) {
  const queryClient = useQueryClient();
  const direct = useQuery({
    queryKey: orgKeys.children(slug),
    queryFn: () => getOrgChildren(slug),
    enabled: !!slug,
    retry: false,
  });
  const unsupported = direct.isError && getApiErrorStatus(direct.error) === 404;

  const fanout = useQueries({
    queries: unsupported
      ? facilities.map((f) => ({
          queryKey: facilityKeys.roster(f.id),
          queryFn: () => getRoster(f.id),
        }))
      : [],
  });

  const rows: OrgRosterRow[] | undefined = useMemo(() => {
    if (direct.data) return direct.data;
    if (!unsupported) return undefined;
    return fanout.flatMap((q, i) =>
      (q.data ?? []).map((r) => ({
        ...r,
        facilityId: facilities[i].id,
        facilityName: facilities[i].name,
      })),
    );
  }, [direct.data, unsupported, fanout, facilities]);

  const fanoutFailed = fanout.find((q) => q.isError);
  const isLoading =
    direct.isPending || (unsupported && fanout.some((q) => q.isPending));
  const isError = unsupported ? !!fanoutFailed : direct.isError;

  const refetch = () => {
    if (unsupported) {
      fanout.forEach((q) => q.refetch());
    } else {
      direct.refetch();
    }
  };

  /** Invalidate whichever source is live (after a roster mutation on any site). */
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: orgKeys.children(slug) });
    facilities.forEach((f) =>
      queryClient.invalidateQueries({ queryKey: facilityKeys.roster(f.id) }),
    );
  };

  return {
    rows,
    isLoading,
    isError,
    error: unsupported ? fanoutFailed?.error : direct.error,
    refetch,
    invalidate,
    source: unsupported ? ('fanout' as const) : ('organisation' as const),
  };
}
