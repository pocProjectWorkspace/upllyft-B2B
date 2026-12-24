import { describe, expect, it } from 'vitest';
import type { MyOrgMembership, User } from '@upllyft-b2b/types';
import { reachableOrganisations, siteMembershipsFor } from './access';

const orgMember = (
  slug: string,
  role: 'ADMIN' | 'MEMBER' = 'MEMBER',
): MyOrgMembership => ({
  role,
  status: 'ACTIVE',
  joinedAt: null,
  organization: {
    id: `id-${slug}`,
    name: `Org ${slug}`,
    slug,
    status: 'ACTIVE',
  },
});

const user = (
  facilityMemberships: User['facilityMemberships'],
): Pick<User, 'facilityMemberships'> => ({
  facilityMemberships,
});

const site = (
  organizationSlug: string,
  over: Partial<NonNullable<User['facilityMemberships']>[number]> = {},
) => ({
  facilityId: 'f1',
  facilityName: 'Little Explorers Nursery',
  facilityType: 'NURSERY' as const,
  organizationId: `id-${organizationSlug}`,
  organizationSlug,
  role: 'KEYWORKER',
  status: 'ACTIVE',
  ...over,
});

describe('siteMembershipsFor', () => {
  it('returns only ACTIVE site memberships inside the given org', () => {
    const u = user([site('a'), site('a', { status: 'SUSPENDED' }), site('b')]);
    expect(siteMembershipsFor(u, 'a')).toHaveLength(1);
    expect(siteMembershipsFor(u, 'c')).toHaveLength(0);
    expect(siteMembershipsFor(null, 'a')).toHaveLength(0);
    expect(
      siteMembershipsFor({ facilityMemberships: undefined }, 'a'),
    ).toHaveLength(0);
  });
});

describe('reachableOrganisations', () => {
  it('unions org memberships and site-only memberships, org membership winning', () => {
    const orgs = [
      orgMember('a', 'ADMIN'),
      { ...orgMember('b'), status: 'SUSPENDED' },
    ];
    const u = user([site('a'), site('c')]);
    const out = reachableOrganisations(orgs, u);
    expect(out.map((o) => [o.slug, o.via, o.role])).toEqual([
      ['a', 'organisation', 'ADMIN'],
      ['c', 'site', 'KEYWORKER'],
    ]);
    expect(out.find((o) => o.slug === 'c')?.name).toBe(
      'Little Explorers Nursery',
    );
  });

  it('copes with no data from either source', () => {
    expect(reachableOrganisations(undefined, null)).toEqual([]);
  });
});
