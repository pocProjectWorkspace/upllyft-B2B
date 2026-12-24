import { z } from 'zod';

/** Countries the platform serves today; mirrors the platform's setup wizard list. */
export const COUNTRIES = ['India', 'UAE', 'Saudi Arabia'] as const;

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .optional()
    .or(z.literal(''));

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (v) => v === '' || /^https?:\/\/\S+$/i.test(v),
    'Enter a full URL starting with http:// or https://',
  )
  .optional()
  .or(z.literal(''));

const optionalEmail = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || z.string().email().safeParse(v).success,
    'Enter a valid email address',
  )
  .optional()
  .or(z.literal(''));

export const hexColor = z
  .string()
  .trim()
  .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, 'Use a hex colour like #14b8a6');

/** Setup step 1 — who you are. */
export const setupProfileSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Tell families what your organisation does')
    .max(2000),
  website: optionalUrl,
});
export type SetupProfileValues = z.infer<typeof setupProfileSchema>;

/** Setup step 2 — where you are and how to reach you. An email or a phone is required. */
export const setupContactSchema = z
  .object({
    region: z.string().trim().min(1, 'Choose a country'),
    city: z.string().trim().min(1, 'Enter your city').max(120),
    address: optionalTrimmed(300),
    contactEmail: optionalEmail,
    contactPhone: optionalTrimmed(40),
    registrationNumber: optionalTrimmed(60),
  })
  .refine((v) => !!(v.contactEmail || v.contactPhone), {
    message: 'An email or a phone number is required',
    path: ['contactEmail'],
  });
export type SetupContactValues = z.infer<typeof setupContactSchema>;

/** Invite a colleague to the organisation. */
export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter an email')
    .email('Enter a valid email address'),
  name: optionalTrimmed(120),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
});
export type InviteMemberValues = z.infer<typeof inviteMemberSchema>;

/** Organisation settings — details and branding. */
export const orgSettingsSchema = z.object({
  name: z.string().trim().min(2, 'Enter the organisation name').max(120),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  website: optionalUrl,
  primaryColor: hexColor,
  secondaryColor: hexColor,
  accentColor: hexColor,
});
export type OrgSettingsValues = z.infer<typeof orgSettingsSchema>;

/** Drop empty strings so PATCH payloads only carry fields with a value or an explicit clear. */
export function compact<T extends Record<string, unknown>>(
  values: T,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(values).filter(([, v]) => v !== '' && v !== undefined),
  ) as Partial<T>;
}
