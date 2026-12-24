import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MyOrgMembership } from '@upllyft-b2b/types';
import { renderWithQuery } from '@/test/render';

const replace = vi.fn();
let pathname = '/org/bright-start';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => pathname,
}));

const auth = { isReady: true, user: { id: 'u1', role: 'USER' } };
vi.mock('@upllyft-b2b/api-client', () => ({
  useRequireAuth: () => auth,
  useAuth: () => ({ user: auth.user, isLoading: false }),
}));

const access: {
  membership: MyOrgMembership | undefined;
  isPlatformAdmin: boolean;
  isResolved: boolean;
  query: { isError: boolean };
} = {
  membership: undefined,
  isPlatformAdmin: false,
  isResolved: true,
  query: { isError: false },
};
const site = { count: 0 };
vi.mock('@/hooks/use-organizations', () => ({
  useOrgAccess: () => ({
    ...access,
    siteMemberships: [],
    hasAccess: access.isPlatformAdmin || !!access.membership || site.count > 0,
  }),
}));

import { OrgProtect } from './org-protect';

const member = (status: string): MyOrgMembership => ({
  role: 'ADMIN',
  status: 'ACTIVE',
  joinedAt: null,
  organization: {
    id: 'o1',
    name: 'Bright Start',
    slug: 'bright-start',
    status: status as MyOrgMembership['organization']['status'],
  },
});

describe('OrgProtect', () => {
  beforeEach(() => {
    pathname = '/org/bright-start';
    access.membership = undefined;
    access.isPlatformAdmin = false;
    access.isResolved = true;
    access.query = { isError: false };
    auth.user = { id: 'u1', role: 'USER' };
    site.count = 0;
  });

  it('lets site-only staff in through their facility membership', () => {
    site.count = 1;
    renderWithQuery(
      <OrgProtect slug="bright-start">
        <p>workspace</p>
      </OrgProtect>,
    );
    expect(screen.getByText('workspace')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('renders children for an ACTIVE member of an ACTIVE org', () => {
    access.membership = member('ACTIVE');
    renderWithQuery(
      <OrgProtect slug="bright-start">
        <p>workspace</p>
      </OrgProtect>,
    );
    expect(screen.getByText('workspace')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('sends a member of a not-yet-active org to the setup wizard', () => {
    access.membership = member('SETTING_UP');
    renderWithQuery(
      <OrgProtect slug="bright-start">
        <p>workspace</p>
      </OrgProtect>,
    );
    expect(screen.queryByText('workspace')).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/org/bright-start/setup');
  });

  it('lets that same member see the setup page itself', () => {
    pathname = '/org/bright-start/setup';
    access.membership = member('IN_REVIEW');
    renderWithQuery(
      <OrgProtect slug="bright-start">
        <p>setup</p>
      </OrgProtect>,
    );
    expect(screen.getByText('setup')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('bounces non-members to the resolver once memberships have resolved', () => {
    access.membership = undefined;
    renderWithQuery(
      <OrgProtect slug="bright-start">
        <p>workspace</p>
      </OrgProtect>,
    );
    expect(screen.queryByText('workspace')).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('lets platform admins in with no membership', () => {
    access.isPlatformAdmin = true;
    auth.user = { id: 'a1', role: 'SUPERADMIN' };
    renderWithQuery(
      <OrgProtect slug="bright-start">
        <p>workspace</p>
      </OrgProtect>,
    );
    expect(screen.getByText('workspace')).toBeInTheDocument();
  });
});
