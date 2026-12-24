import type {
  Emirate,
  FacilityRole,
  LicenseAuthority,
  OrgKind,
} from '@upllyft-b2b/types';

export const ORG_KIND_LABEL: Record<OrgKind, string> = {
  CLINIC_GROUP: 'Clinic / therapy centre',
  NURSERY_GROUP: 'Nursery group',
  SCHOOL_GROUP: 'School group',
  NGO: 'NGO',
  PLATFORM: 'Platform',
};

export const LICENSE_AUTHORITY_LABEL: Record<LicenseAuthority, string> = {
  DHA: 'DHA — Dubai Health Authority',
  DOH: 'DOH — Department of Health, Abu Dhabi',
  MOHAP: 'MOHAP — Ministry of Health and Prevention',
  KHDA: 'KHDA — Knowledge & Human Development Authority',
  ADEK: 'ADEK — Department of Education & Knowledge',
  MOE: 'MOE — Ministry of Education',
  OTHER: 'Other',
};

export const EMIRATE_LABEL: Record<Emirate, string> = {
  ABU_DHABI: 'Abu Dhabi',
  DUBAI: 'Dubai',
  SHARJAH: 'Sharjah',
  AJMAN: 'Ajman',
  UMM_AL_QUWAIN: 'Umm Al Quwain',
  RAS_AL_KHAIMAH: 'Ras Al Khaimah',
  FUJAIRAH: 'Fujairah',
};

export const FACILITY_ROLE_LABEL: Record<FacilityRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Administrator',
  CLINICAL_LEAD: 'Clinical lead',
  THERAPIST: 'Therapist',
  INCLUSION_LEAD: 'Inclusion lead',
  KEYWORKER: 'Keyworker',
  RECEPTION: 'Reception',
  BILLING: 'Billing',
};

export const FACILITY_ROLE_HINT: Record<FacilityRole, string> = {
  OWNER: 'Runs the site; can do everything here.',
  ADMIN: 'Manages staff, rooms and the roster.',
  CLINICAL_LEAD: 'Leads clinical work at a clinic.',
  THERAPIST: 'Delivers sessions and writes clinical notes (clinics only).',
  INCLUSION_LEAD:
    'Owns the concern → conversation → referral pathway (nursery SENCO).',
  KEYWORKER: 'Room staff who record day-to-day observations.',
  RECEPTION: 'Front desk: bookings and families.',
  BILLING: 'Invoices and payments.',
};
