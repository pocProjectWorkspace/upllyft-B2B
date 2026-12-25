'use client';

import { useMemo } from 'react';
import { FACILITY_ADMIN_ROLES } from '@upllyft-b2b/types';
import { useFacility } from '@/hooks/use-facilities';
import { useOrgAccess } from '@/hooks/use-organizations';

/**
 * Who may use the clinic workspace of one facility, and at what level.
 *
 * The platform's `useClinicAccess` is role-based (platform admin, or a therapist
 * who owns their practice). Here the facility is explicit in the URL, so access
 * is: platform staff, an org ADMIN of the owning organisation, or an ACTIVE site
 * member; `canManageClinic` is the admin subset (org ADMIN, platform staff,
 * facility OWNER/ADMIN). The API enforces every request too.
 */
export function useClinicAccess(slug: string, facilityId: string) {
  const org = useOrgAccess(slug);
  const facility = useFacility(facilityId);

  const siteRole = useMemo(
    () =>
      org.siteMemberships.find((m) => m.facilityId === facilityId)?.role ??
      null,
    [org.siteMemberships, facilityId],
  );

  const isClinic = facility.data?.type === 'CLINIC';
  const belongsToOrg =
    !facility.data || !org.user || facility.data.organization.slug === slug;
  const canAccessClinic = org.hasAccess && belongsToOrg;
  const canManageClinic =
    org.canManage ||
    (!!siteRole &&
      (FACILITY_ADMIN_ROLES as readonly string[]).includes(siteRole));

  return {
    facility,
    isClinic,
    canAccessClinic,
    canManageClinic,
    siteRole,
    isPlatformAdmin: org.isPlatformAdmin,
    isResolved: org.isResolved && !facility.isPending,
    user: org.user,
  };
}
