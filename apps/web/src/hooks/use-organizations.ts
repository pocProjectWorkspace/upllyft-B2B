'use client';

import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@upllyft-b2b/api-client';
import {
  isPlatformAdmin,
  type UpdateOrgSettingsPayload,
} from '@upllyft-b2b/types';
import { facilityKeys, getMyFacilities } from '@/lib/api/facilities';
import {
  getMyOrganizations,
  getOrganization,
  getOrganizationStats,
  myOrganizationsKey,
  orgKeys,
  updateOrgSettings,
} from '@/lib/api/organizations';
import { findMembership, siteMembershipsFor } from '@/lib/access';

/** The signed-in user's memberships. Platform admins skip it (they can open any org). */
export function useMyOrganizations(options: { enabled?: boolean } = {}) {
  const { user, isLoading } = useAuth();
  const admin = isPlatformAdmin(user?.role);
  return useQuery({
    queryKey: myOrganizationsKey(user?.id),
    queryFn: getMyOrganizations,
    enabled: (options.enabled ?? true) && !isLoading && !!user && !admin,
  });
}

/** Membership + role flags for one org slug, derived from the shared memberships query. */
export function useOrgAccess(slug: string) {
  const { user } = useAuth();
  const orgs = useMyOrganizations();
  const admin = isPlatformAdmin(user?.role);
  const membership = useMemo(
    () => findMembership(orgs.data, slug),
    [orgs.data, slug],
  );
  // Site-only staff (a keyworker whose group admin never added them as an org
  // member) reach the workspace through /auth/me's facilityMemberships.
  const siteMemberships = useMemo(
    () => siteMembershipsFor(user, slug),
    [user, slug],
  );
  return {
    user,
    membership,
    siteMemberships,
    hasAccess: admin || !!membership || siteMemberships.length > 0,
    isPlatformAdmin: admin,
    canManage: admin || membership?.role === 'ADMIN',
    isResolved: admin || orgs.isSuccess || orgs.isError,
    query: orgs,
  };
}

export function useOrganization(slug: string) {
  return useQuery({
    queryKey: orgKeys.detail(slug),
    queryFn: () => getOrganization(slug),
    enabled: !!slug,
  });
}

export function useOrganizationStats(slug: string) {
  return useQuery({
    queryKey: orgKeys.stats(slug),
    queryFn: () => getOrganizationStats(slug),
    enabled: !!slug,
  });
}

/** This org's facilities: `GET /facilities` returns every site the caller staffs, filtered here. */
export function useOrgFacilities(organizationId: string | undefined) {
  const query = useQuery({
    queryKey: facilityKeys.mine(),
    queryFn: getMyFacilities,
  });
  const data = useMemo(
    () =>
      organizationId
        ? (query.data ?? []).filter((f) => f.organizationId === organizationId)
        : [],
    [query.data, organizationId],
  );
  return { ...query, data };
}

export function useUpdateOrgSettings(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateOrgSettingsPayload) =>
      updateOrgSettings(slug, payload),
    onSuccess: (org) => {
      queryClient.setQueryData(orgKeys.detail(slug), org);
      queryClient.invalidateQueries({ queryKey: orgKeys.stats(slug) });
    },
  });
}
