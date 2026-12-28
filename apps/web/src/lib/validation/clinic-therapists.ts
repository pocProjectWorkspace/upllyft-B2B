import { CREDENTIAL_STATUSES } from '@upllyft-b2b/types';
import { z } from 'zod';

/** "+ Add Therapist" (`POST /admin/clinic/therapists`). Name and email are the platform's required set. */
export const addTherapistSchema = z.object({
  name: z.string().trim().min(1, 'Enter the therapist’s name').max(120),
  email: z
    .string()
    .trim()
    .min(1, 'Enter an email address')
    .email('Enter a valid email address'),
  title: z.string().trim().max(120, 'Use at most 120 characters'),
  phone: z.string().trim().max(40, 'Use at most 40 characters'),
  specializations: z.array(z.string().trim().min(1)).max(20),
});
export type AddTherapistValues = z.infer<typeof addTherapistSchema>;

export const ADD_THERAPIST_DEFAULTS: AddTherapistValues = {
  name: '',
  email: '',
  title: '',
  phone: '',
  specializations: [],
};

/** Licence verification (`PATCH /admin/therapists/:id/credentials`). */
export const licenceSchema = z.object({
  licenceNumber: z.string().trim().max(80, 'Use at most 80 characters'),
  licenceExpiry: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || !Number.isNaN(Date.parse(v)),
      'Enter a valid date',
    ),
  credentialStatus: z.enum(CREDENTIAL_STATUSES as [string, ...string[]]),
});
export type LicenceValues = z.infer<typeof licenceSchema>;

/** One availability slot of the schedule editor; the API validates nothing inside the array. */
export function validateSlots(
  slots: { dayOfWeek: number; startTime: string; endTime: string }[],
): string | null {
  for (const s of slots) {
    if (!s.startTime || !s.endTime)
      return 'Every slot needs a start and an end time.';
    if (s.endTime <= s.startTime) return 'A slot must end after it starts.';
  }
  return null;
}

/** The platform's session-type checks, in its words. */
export function validateSessionTypeDrafts(
  drafts: {
    name: string;
    duration: number;
    defaultPrice: number;
    overridePrice: string;
  }[],
): string | null {
  for (const d of drafts) {
    if (!d.name.trim()) return 'All session types must have a name.';
    if (d.duration < 1) return 'Duration must be at least 1 minute.';
    if (d.defaultPrice < 0) return 'Price cannot be negative.';
    if (d.overridePrice !== '' && Number(d.overridePrice) < 0)
      return 'Price cannot be negative.';
  }
  return null;
}
