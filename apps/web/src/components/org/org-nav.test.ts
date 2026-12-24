import { describe, expect, it } from 'vitest';
import { isNavItemActive, orgNavItems } from './org-nav';

describe('orgNavItems', () => {
  it('builds hrefs under the org slug with Overview as the exact root', () => {
    const items = orgNavItems('bright-start');
    expect(items[0]).toMatchObject({ href: '/org/bright-start', exact: true });
    expect(items.map((i) => i.label)).toEqual([
      'Overview',
      'Facilities',
      'Staff',
      'Children',
      'Settings',
    ]);
    expect(items.find((i) => i.label === 'Settings')?.adminOnly).toBe(true);
  });
});

describe('isNavItemActive', () => {
  const [overview, facilities] = orgNavItems('x');
  it('matches the overview only on its exact path', () => {
    expect(isNavItemActive(overview, '/org/x')).toBe(true);
    expect(isNavItemActive(overview, '/org/x/facilities')).toBe(false);
  });
  it('matches sections on their path and sub-paths but not siblings sharing a prefix', () => {
    expect(isNavItemActive(facilities, '/org/x/facilities')).toBe(true);
    expect(isNavItemActive(facilities, '/org/x/facilities/abc')).toBe(true);
    expect(isNavItemActive(facilities, '/org/x/facilities-archive')).toBe(
      false,
    );
  });
});
