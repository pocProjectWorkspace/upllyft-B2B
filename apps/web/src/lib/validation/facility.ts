import { z } from 'zod';
import {
  authorityValidFor,
  type FacilityType,
  type LicenseAuthority,
} from '@upllyft-b2b/types';

export const FACILITY_TYPE_VALUES = ['CLINIC', 'NURSERY', 'SCHOOL'] as const;
export const LICENSE_AUTHORITY_VALUES = [
  'DHA',
  'DOH',
  'MOHAP',
  'KHDA',
  'ADEK',
  'MOE',
  'OTHER',
] as const;
export const EMIRATE_VALUES = [
  'ABU_DHABI',
  'DUBAI',
  'SHARJAH',
  'AJMAN',
  'UMM_AL_QUWAIN',
  'RAS_AL_KHAIMAH',
  'FUJAIRAH',
] as const;
export const FACILITY_ROLE_VALUES = [
  'OWNER',
  'ADMIN',
  'CLINICAL_LEAD',
  'THERAPIST',
  'INCLUSION_LEAD',
  'KEYWORKER',
  'RECEPTION',
  'BILLING',
] as const;

/** Optional text that the form holds as '' when blank; `compact()` drops it before sending. */
const optionalText = (max: number) =>
  z.string().trim().max(max, `Use at most ${max} characters`);

/** '' or one of the allowed values. */
const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(['', ...values] as unknown as [string, ...string[]]);

const optionalEmail = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || z.string().email().safeParse(v).success,
    'Enter a valid email address',
  );

const facilityBase = {
  name: z.string().trim().min(2, 'Enter the site name').max(120),
  licenseNo: optionalText(60),
  licenseAuthority: optionalEnum(LICENSE_AUTHORITY_VALUES),
  emirate: optionalEnum(EMIRATE_VALUES),
  address: optionalText(300),
  phone: optionalText(40),
  email: optionalEmail,
};

function authorityFitsType(v: { type: string; licenseAuthority: string }) {
  return (
    !v.licenseAuthority ||
    authorityValidFor(
      v.type as FacilityType,
      v.licenseAuthority as LicenseAuthority,
    )
  );
}

/**
 * Create a site. The licence authority must suit the site type: a nursery is never
 * DHA-licensed (same invariant the API enforces; see packages/types facility.ts).
 */
export const createFacilitySchema = z
  .object({ type: z.enum(FACILITY_TYPE_VALUES), ...facilityBase })
  .refine(authorityFitsType, {
    message: 'That licensing authority does not regulate this kind of site',
    path: ['licenseAuthority'],
  });
export type FacilityFormValues = z.infer<typeof createFacilitySchema>;

/** Same fields when editing; `type` is shown but cannot change. */
export const editFacilitySchema = createFacilitySchema;

export const roomSchema = z.object({
  name: z.string().trim().min(1, 'Enter a room name').max(60),
  ageBandLabel: optionalText(40),
});
export type RoomValues = z.infer<typeof roomSchema>;

export const addStaffSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter an email')
    .email('Enter a valid email address'),
  role: z.enum(FACILITY_ROLE_VALUES),
});
export type AddStaffValues = z.infer<typeof addStaffSchema>;

export const rosterChildSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter the child’s name').max(80),
  dateOfBirth: z
    .string()
    .min(1, 'Enter a date of birth')
    .refine(
      (v) => !Number.isNaN(Date.parse(v)) && new Date(v) <= new Date(),
      'Enter a date in the past',
    ),
  gender: z.enum(['male', 'female', 'other'], { message: 'Choose an option' }),
  roomId: z.string(),
  keyworkerId: z.string(),
  guardianName: z.string().trim().min(1, 'Enter the guardian’s name').max(120),
  guardianEmail: z
    .string()
    .trim()
    .min(1, 'Enter the guardian’s email')
    .email('Enter a valid email address'),
  guardianPhone: optionalText(40),
  guardianRelationship: optionalText(40),
});
export type RosterChildValues = z.infer<typeof rosterChildSchema>;

/** Drop '' and undefined so payloads only carry fields with a value. */
export function compact<T extends Record<string, unknown>>(
  values: T,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(values).filter(([, v]) => v !== '' && v !== undefined),
  ) as Partial<T>;
}
