import {
  Baby,
  Building2,
  LayoutDashboard,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface OrgNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Match only the exact path (for the overview), not every sub-route. */
  exact?: boolean;
  /** Only org admins and platform staff see it. */
  adminOnly?: boolean;
}

export function orgNavItems(slug: string): OrgNavItem[] {
  const base = `/org/${slug}`;
  return [
    { label: 'Overview', href: base, icon: LayoutDashboard, exact: true },
    { label: 'Facilities', href: `${base}/facilities`, icon: Building2 },
    { label: 'Staff', href: `${base}/staff`, icon: Users },
    { label: 'Children', href: `${base}/children`, icon: Baby },
    {
      label: 'Settings',
      href: `${base}/settings`,
      icon: Settings,
      adminOnly: true,
    },
  ];
}

export function isNavItemActive(
  item: Pick<OrgNavItem, 'href' | 'exact'>,
  pathname: string,
): boolean {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
