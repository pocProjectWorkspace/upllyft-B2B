/** Date helpers used by the clinic screens, kept to the platform's output formats. */

export function calculateAge(dob: string, now = new Date()): number {
  const birth = new Date(dob);
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate()))
    age--;
  return age;
}

/** "Mar 4, 2020" — the platform's `formatDate` on the clinic pages. */
export function formatDateUS(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function timeAgo(
  dateStr: string | null | undefined,
  now = new Date(),
): string {
  if (!dateStr) return 'Never';
  const diffDays = Math.floor(
    (now.getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return formatDateUS(dateStr);
}

/** "9:30 AM" — the platform's `formatTime` on the schedule screens. */
export function formatTime12(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** "YYYY-MM-DD" in local time (not `toISOString`, which shifts the day near midnight). */
export function toDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Sunday-first week containing `ref`, as the platform's `getWeekDates`. */
export function getWeekDates(ref: Date): Date[] {
  const start = new Date(ref);
  start.setDate(start.getDate() - ref.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function sameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

/** Booking status chip colours (platform `statusColor`). */
export function bookingStatusColor(status: string): string {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'IN_PROGRESS':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'COMPLETED':
      return 'bg-green-50 text-green-700 border-green-200';
    case 'PENDING_PAYMENT':
    case 'PENDING_ACCEPTANCE':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-gray-50 text-gray-600 border-gray-200';
  }
}

export function bookingStatusLabel(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
