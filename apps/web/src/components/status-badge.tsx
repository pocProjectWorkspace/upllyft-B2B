import { Badge, type BadgeProps } from '@upllyft-b2b/ui';
import type {
  AffiliationStatus,
  FacilityComplianceStatus,
  FacilityType,
  MemberStatus,
  OrgMemberStatus,
  OrgStatus,
} from '@upllyft-b2b/types';
import { humanize } from '@/lib/format';

type Color = NonNullable<BadgeProps['color']>;
type Spec = { label: string; color: Color };

export const ORG_STATUS: Record<OrgStatus, Spec> = {
  INVITED: { label: 'Invited', color: 'gray' },
  SETTING_UP: { label: 'Setting up', color: 'yellow' },
  IN_REVIEW: { label: 'In review', color: 'blue' },
  ACTIVE: { label: 'Active', color: 'green' },
  SUSPENDED: { label: 'Suspended', color: 'red' },
};

export const COMPLIANCE_STATUS: Record<FacilityComplianceStatus, Spec> = {
  DRAFT: { label: 'Draft', color: 'gray' },
  IN_REVIEW: { label: 'In review', color: 'blue' },
  ACTIVE: { label: 'Active', color: 'green' },
  SUSPENDED: { label: 'Suspended', color: 'red' },
};

export const MEMBER_STATUS: Record<MemberStatus, Spec> = {
  PENDING: { label: 'Pending', color: 'yellow' },
  ACTIVE: { label: 'Active', color: 'green' },
  SUSPENDED: { label: 'Suspended', color: 'red' },
  BANNED: { label: 'Banned', color: 'red' },
  LEFT: { label: 'Left', color: 'gray' },
};

export const ORG_MEMBER_STATUS: Record<OrgMemberStatus, Spec> = {
  PENDING: { label: 'Pending', color: 'yellow' },
  AWAITING_REVIEW: { label: 'Awaiting review', color: 'yellow' },
  INVITED: { label: 'Invited', color: 'gray' },
  ACTIVE: { label: 'Active', color: 'green' },
  SUSPENDED: { label: 'Suspended', color: 'red' },
  DEACTIVATED: { label: 'Deactivated', color: 'gray' },
  REJECTED: { label: 'Rejected', color: 'red' },
};

export const AFFILIATION_STATUS: Record<AffiliationStatus, Spec> = {
  PENDING_CONSENT: { label: 'Awaiting consent', color: 'yellow' },
  ACTIVE: { label: 'Active', color: 'green' },
  ENDED: { label: 'Ended', color: 'gray' },
};

export const FACILITY_TYPE: Record<FacilityType, Spec> = {
  CLINIC: { label: 'Clinic', color: 'teal' },
  NURSERY: { label: 'Nursery', color: 'purple' },
  SCHOOL: { label: 'School', color: 'blue' },
};

function pick<K extends string>(
  map: Record<K, Spec>,
  value: K | string | null | undefined,
): Spec {
  if (value && value in map) return map[value as K];
  return { label: humanize(value) || 'Unknown', color: 'gray' };
}

export function OrgStatusBadge({
  status,
}: {
  status: OrgStatus | string | null | undefined;
}) {
  const s = pick(ORG_STATUS, status);
  return <Badge color={s.color}>{s.label}</Badge>;
}

export function ComplianceBadge({
  status,
}: {
  status: FacilityComplianceStatus | string | null | undefined;
}) {
  const s = pick(COMPLIANCE_STATUS, status);
  return <Badge color={s.color}>{s.label}</Badge>;
}

export function MemberStatusBadge({
  status,
}: {
  status: MemberStatus | string | null | undefined;
}) {
  const s = pick(MEMBER_STATUS, status);
  return <Badge color={s.color}>{s.label}</Badge>;
}

export function OrgMemberStatusBadge({
  status,
}: {
  status: OrgMemberStatus | string | null | undefined;
}) {
  const s = pick(ORG_MEMBER_STATUS, status);
  return <Badge color={s.color}>{s.label}</Badge>;
}

export function AffiliationBadge({
  status,
}: {
  status: AffiliationStatus | string | null | undefined;
}) {
  const s = pick(AFFILIATION_STATUS, status);
  return <Badge color={s.color}>{s.label}</Badge>;
}

export function FacilityTypeBadge({
  type,
}: {
  type: FacilityType | string | null | undefined;
}) {
  const s = pick(FACILITY_TYPE, type);
  return <Badge color={s.color}>{s.label}</Badge>;
}

export function RoleBadge({ role }: { role: string | null | undefined }) {
  const color: Color = role === 'OWNER' || role === 'ADMIN' ? 'teal' : 'gray';
  return <Badge color={color}>{humanize(role) || 'Member'}</Badge>;
}
