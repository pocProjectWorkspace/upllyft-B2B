import type { AvailabilityStatus, CredentialStatus } from '@upllyft-b2b/types';
import { Clock, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react';

export const CREDENTIAL_BADGE: Record<
  CredentialStatus,
  { label: string; className: string; icon: LucideIcon }
> = {
  VERIFIED: {
    label: 'Verified',
    className: 'bg-green-50 text-green-700 border-green-200',
    icon: ShieldCheck,
  },
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  EXPIRED: {
    label: 'Expired',
    className: 'bg-red-50 text-red-700 border-red-200',
    icon: ShieldAlert,
  },
};

/** The platform's `CredentialBadge`: `sm` on directory cards, `md` on the detail header. */
export function CredentialBadge({
  status,
  size = 'sm',
}: {
  status: CredentialStatus | string;
  size?: 'sm' | 'md';
}) {
  const c =
    CREDENTIAL_BADGE[status as CredentialStatus] ?? CREDENTIAL_BADGE.PENDING;
  const Icon = c.icon;
  return (
    <span
      className={`inline-flex items-center font-medium border ${
        size === 'md'
          ? 'gap-1.5 px-2.5 py-1 text-xs rounded-lg'
          : 'gap-1 px-2 py-0.5 text-xs rounded-md'
      } ${c.className}`}
    >
      <Icon
        className={size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3'}
        aria-hidden="true"
      />
      {c.label}
    </span>
  );
}

const AVAILABILITY: Record<AvailabilityStatus, { label: string; dot: string }> =
  {
    available: { label: 'Available', dot: 'bg-green-500' },
    busy: { label: 'Busy', dot: 'bg-amber-500' },
    off: { label: 'Off Today', dot: 'bg-gray-400' },
  };

export function AvailabilityBadge({
  status,
}: {
  status: AvailabilityStatus | string;
}) {
  const c = AVAILABILITY[status as AvailabilityStatus] ?? AVAILABILITY.off;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-gray-600">
      <span className={`w-2 h-2 rounded-full ${c.dot}`} aria-hidden="true" />
      {c.label}
    </span>
  );
}
