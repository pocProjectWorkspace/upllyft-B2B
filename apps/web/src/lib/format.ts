import { format, formatDistanceToNow, parseISO } from 'date-fns';

/** `CLINIC_GROUP` → `Clinic group`. For enum values with no dedicated label. */
export function humanize(value: string | null | undefined): string {
  if (!value) return '';
  const lower = value.toLowerCase().replace(/_/g, ' ');
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function formatDate(
  iso: string | null | undefined,
  pattern = 'd MMM yyyy',
): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), pattern);
  } catch {
    return '—';
  }
}

export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true });
  } catch {
    return '—';
  }
}

/** Age in whole years and months from an ISO date of birth, e.g. "3y 4m". */
export function formatAge(
  dateOfBirth: string | null | undefined,
  now = new Date(),
): string {
  if (!dateOfBirth) return '—';
  const dob = parseISO(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return '—';
  let months =
    (now.getFullYear() - dob.getFullYear()) * 12 +
    (now.getMonth() - dob.getMonth());
  if (now.getDate() < dob.getDate()) months -= 1;
  if (months < 0) return '—';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest}m`;
  return rest === 0 ? `${years}y` : `${years}y ${rest}m`;
}

export function initialsOf(
  name: string | null | undefined,
  fallback = '?',
): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
