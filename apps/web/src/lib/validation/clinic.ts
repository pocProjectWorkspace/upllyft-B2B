import { z } from 'zod';

export const REFERRAL_OPTIONS = [
  'Walk-in',
  'GP / Paediatrician',
  'School',
  'Community Health Center',
  'Online',
  'Other',
] as const;
export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
export const RELATIONSHIP_OPTIONS = [
  'Mother',
  'Father',
  'Guardian',
  'Grandparent',
  'Other',
] as const;

const optionalText = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters`);

/** Walk-in registration (`POST /admin/patients`). Required fields match the platform's modal. */
export const walkinPatientSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter the child’s first name').max(80),
  lastName: z.string().trim().min(1, 'Enter the child’s last name').max(80),
  dateOfBirth: z
    .string()
    .min(1, 'Enter a date of birth')
    .refine(
      (v) => !Number.isNaN(Date.parse(v)) && new Date(v) <= new Date(),
      'Enter a date in the past',
    ),
  gender: z.enum(GENDER_OPTIONS),
  referralSource: z.enum(REFERRAL_OPTIONS),
  primaryConcern: optionalText(2000),
  guardianName: z.string().trim().min(1, 'Enter the guardian’s name').max(120),
  guardianRelationship: z.enum(RELATIONSHIP_OPTIONS),
  guardianPhone: z.string().trim().min(1, 'Enter the guardian’s phone').max(40),
  guardianEmail: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || z.string().email().safeParse(v).success,
      'Enter a valid email address',
    ),
});
export type WalkinPatientValues = z.infer<typeof walkinPatientSchema>;

export const WALKIN_DEFAULTS: WalkinPatientValues = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: 'Male',
  referralSource: 'Walk-in',
  primaryConcern: '',
  guardianName: '',
  guardianRelationship: 'Mother',
  guardianPhone: '',
  guardianEmail: '',
};
