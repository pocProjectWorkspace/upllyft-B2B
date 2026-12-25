import {
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Stethoscope,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface ClinicNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Only org admins, facility OWNER/ADMIN and platform staff. */
  adminOnly?: boolean;
  /** Not ported yet (or, like Messages, not live on the platform either). */
  disabled?: boolean;
  exact?: boolean;
}

/** Same items and order as the platform's clinic `AdminSidebar`. */
export function clinicNavItems(
  slug: string,
  facilityId: string,
): ClinicNavItem[] {
  const base = `/org/${slug}/clinic/${facilityId}`;
  return [
    { label: 'Dashboard', href: base, icon: LayoutDashboard, exact: true },
    { label: 'Patients', href: `${base}/patients`, icon: Users },
    {
      label: 'Therapists',
      href: `${base}/therapists`,
      icon: Stethoscope,
      adminOnly: true,
      disabled: true,
    },
    {
      label: "Today's Board",
      href: `${base}/tracking`,
      icon: ClipboardList,
      disabled: true,
    },
    {
      label: 'Outcomes',
      href: `${base}/outcomes`,
      icon: TrendingUp,
      disabled: true,
    },
    {
      label: 'Messages',
      href: `${base}/messages`,
      icon: MessageSquare,
      disabled: true,
    },
    {
      label: 'Revenue',
      href: `${base}/reports`,
      icon: CreditCard,
      adminOnly: true,
      disabled: true,
    },
    {
      label: 'Settings',
      href: `${base}/settings`,
      icon: Settings,
      adminOnly: true,
      disabled: true,
    },
  ];
}

export function isClinicNavActive(
  item: Pick<ClinicNavItem, 'href' | 'exact'>,
  pathname: string,
) {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
