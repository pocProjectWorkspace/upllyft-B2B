import { z } from 'zod';
import { EMIRATE_VALUES } from './facility';

export const ORG_KIND_VALUES = [
  'CLINIC_GROUP',
  'NURSERY_GROUP',
  'SCHOOL_GROUP',
  'NGO',
] as const;
export const EDUCATION_AUTHORITIES = ['KHDA', 'ADEK', 'MOE', 'OTHER'] as const;

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2, 'Enter the organisation name').max(120),
  kind: z.enum(ORG_KIND_VALUES),
  adminEmail: z
    .string()
    .trim()
    .min(1, 'Enter the admin’s email')
    .email('Enter a valid email address'),
  adminName: z.string().trim().max(120),
  description: z.string().trim().max(2000),
});
export type CreateOrganizationValues = z.infer<typeof createOrganizationSchema>;

export const onboardNurserySchema = z.object({
  name: z.string().trim().min(2, 'Enter the nursery or school name').max(120),
  type: z.enum(['NURSERY', 'SCHOOL']),
  adminEmail: z
    .string()
    .trim()
    .min(1, 'Enter the admin’s email')
    .email('Enter a valid email address'),
  licenseAuthority: z.enum(EDUCATION_AUTHORITIES),
  emirate: z.enum(EMIRATE_VALUES),
  licenseNo: z.string().trim().max(60),
});
export type OnboardNurseryValues = z.infer<typeof onboardNurserySchema>;

export const reviewNoteSchema = z.object({
  note: z.string().trim().max(2000),
});
