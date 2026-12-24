import { describe, expect, it } from 'vitest';
import { UserRole, type MyOrgMembership } from '@upllyft-b2b/types';
import {
  canAccessOrg,
  canManageOrg,
  findMembership,
  isFacilityAdminRole,
  isOrgActive,
  setupPathFor,
} from './access';

const membership = (over: Partial<MyOrgMembership> = {}): MyOrgMembership => ({
  role: 'MEMBER',
  status: 'ACTIVE',
  joinedAt: null,
  organization: {
    id: 'o1',
    name: 'Bright Start',
    slug: 'bright-start',
    status: 'ACTIVE',
  },
  ...over,
});

describe('findMembership', () => {
  it('returns only an ACTIVE membership for the slug', () => {
    const orgs = [
      membership({ status: 'SUSPENDED' }),
      membership({ organization: { id: 'o2', name: 'Other', slug: 'other' } }),
    ];
    expect(findMembership(orgs, 'bright-start')).toBeUndefined();
    expect(findMembership(orgs, 'other')?.organization.id).toBe('o2');
    expect(findMembership(undefined, 'other')).toBeUndefined();
  });
});

describe('canAccessOrg / canManageOrg', () => {
  it('lets platform ADMIN and SUPERADMIN in without a membership', () => {
    expect(canAccessOrg({ role: UserRole.ADMIN }, undefined)).toBe(true);
    expect(canAccessOrg({ role: UserRole.SUPERADMIN }, undefined)).toBe(true);
    expect(canManageOrg({ role: UserRole.SUPERADMIN }, undefined)).toBe(true);
  });

  it('requires an ACTIVE membership for everyone else', () => {
    expect(canAccessOrg({ role: UserRole.ORGANIZATION }, undefined)).toBe(
      false,
    );
    expect(canAccessOrg({ role: UserRole.ORGANIZATION }, membership())).toBe(
      true,
    );
    expect(canAccessOrg(null, membership())).toBe(true);
  });

  it('only org ADMIN members may manage the org', () => {
    expect(canManageOrg({ role: UserRole.USER }, membership())).toBe(false);
    expect(
      canManageOrg({ role: UserRole.USER }, membership({ role: 'ADMIN' })),
    ).toBe(true);
  });
});

describe('facility and org status helpers', () => {
  it('treats OWNER and ADMIN as facility admins', () => {
    expect(isFacilityAdminRole('OWNER')).toBe(true);
    expect(isFacilityAdminRole('ADMIN')).toBe(true);
    expect(isFacilityAdminRole('KEYWORKER')).toBe(false);
    expect(isFacilityAdminRole(null)).toBe(false);
  });

  it('defaults a missing status to active and builds the setup path', () => {
    expect(isOrgActive(undefined)).toBe(true);
    expect(isOrgActive('IN_REVIEW')).toBe(false);
    expect(setupPathFor('bright-start')).toBe('/org/bright-start/setup');
  });
});
