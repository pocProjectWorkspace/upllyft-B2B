import {
  FACILITY_ADMIN_ROLES,
  isPlatformAdmin,
  type FacilityRole,
  type MyOrgMembership,
  type User,
  type UserFacilityMembership,
} from '@upllyft-b2b/types';

/**
 * Client-side access helpers. These decide what to RENDER; the API enforces
 * access on every request (and lets ADMIN/SUPERADMIN through everywhere).
 */

/** The caller's ACTIVE membership of the org with this slug, if any. */
export function findMembership(
  orgs: MyOrgMembership[] | undefined,
  slug: string,
): MyOrgMembership | undefined {
  return orgs?.find(
    (m) => m.organization.slug === slug && m.status === 'ACTIVE',
  );
}

/** May this user open the org workspace at all? */
export function canAccessOrg(
  user: Pick<User, 'role'> | null | undefined,
  membership: MyOrgMembership | undefined,
): boolean {
  return isPlatformAdmin(user?.role) || !!membership;
}

/** May this user change organisation-level settings, invite members, create sites? */
export function canManageOrg(
  user: Pick<User, 'role'> | null | undefined,
  membership: MyOrgMembership | undefined,
): boolean {
  return isPlatformAdmin(user?.role) || membership?.role === 'ADMIN';
}

/** May this facility role administer the facility (staff, rooms, details)? */
export function isFacilityAdminRole(
  role: FacilityRole | null | undefined,
): boolean {
  return !!role && FACILITY_ADMIN_ROLES.includes(role);
}

/** Where a member of a not-yet-active org must go instead of the workspace. */
export function setupPathFor(slug: string): string {
  return `/org/${slug}/setup`;
}

/** Is this org open for business (anything other than setup/review/suspended)? */
export function isOrgActive(status: string | undefined): boolean {
  return (status ?? 'ACTIVE') === 'ACTIVE';
}

/** ACTIVE site memberships the user holds inside the organisation with this slug. */
export function siteMembershipsFor(
  user: Pick<User, 'facilityMemberships'> | null | undefined,
  slug: string,
): UserFacilityMembership[] {
  return (user?.facilityMemberships ?? []).filter(
    (m) => m.organizationSlug === slug && m.status === 'ACTIVE',
  );
}

/** One entry per organisation the user can open, from org memberships and site memberships. */
export interface ReachableOrg {
  slug: string;
  name: string;
  /** 'ADMIN' | 'MEMBER' for org members; the site role (e.g. 'KEYWORKER') for site-only staff. */
  role: string;
  via: 'organisation' | 'site';
  status?: MyOrgMembership['organization']['status'];
  primaryColor?: string | null;
}

export function reachableOrganisations(
  orgs: MyOrgMembership[] | undefined,
  user: Pick<User, 'facilityMemberships'> | null | undefined,
): ReachableOrg[] {
  const out = new Map<string, ReachableOrg>();
  for (const m of orgs ?? []) {
    if (m.status !== 'ACTIVE') continue;
    out.set(m.organization.slug, {
      slug: m.organization.slug,
      name: m.organization.name,
      role: m.role,
      via: 'organisation',
      status: m.organization.status,
      primaryColor: m.organization.primaryColor,
    });
  }
  for (const f of user?.facilityMemberships ?? []) {
    if (f.status !== 'ACTIVE' || out.has(f.organizationSlug)) continue;
    out.set(f.organizationSlug, {
      slug: f.organizationSlug,
      name: f.facilityName,
      role: f.role,
      via: 'site',
    });
  }
  return [...out.values()];
}
