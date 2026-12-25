import { apiClient } from '@upllyft-b2b/api-client';
import type {
  AssignTherapistResult,
  ClinicStatus,
  ConsentForm,
  CreateWalkinPatientPayload,
  ListPatientsParams,
  PaginatedList,
  PatientDetail,
  PatientListItem,
  PatientOutcomeDetail,
  SendConsentPayload,
  TherapistOption,
  WalkinPatientResult,
} from '@upllyft-b2b/types';

/**
 * Clinic patients, ported from the platform's `clinic/lib/admin-api.ts`.
 *
 * Every call carries `facilityId` so a multi-site organisation can open any of
 * its clinics (platform PR: facility-scoped patients). On an API without that
 * change the parameter is ignored and the caller's JWT clinic is used instead.
 */

export const clinicKeys = {
  all: (facilityId: string) => ['clinic', facilityId] as const,
  patients: (facilityId: string, params: ListPatientsParams) =>
    ['clinic', facilityId, 'patients', params] as const,
  patientDetail: (facilityId: string, childId: string) =>
    ['clinic', facilityId, 'patient', childId] as const,
  patientOutcome: (facilityId: string, childId: string) =>
    ['clinic', facilityId, 'patient', childId, 'outcome'] as const,
  therapistOptions: (facilityId: string) =>
    ['clinic', facilityId, 'therapist-options'] as const,
  consents: (parentUserId: string) =>
    ['consent', 'patient', parentUserId] as const,
};

/** "Ahmed Rashid", or just the first name for records created before last names were asked. */
export function patientFullName(p: {
  firstName: string;
  lastName?: string | null;
}): string {
  return [p.firstName, p.lastName].filter(Boolean).join(' ');
}

function withFacility<T extends object>(facilityId: string, params?: T) {
  return { facilityId, ...(params ?? {}) };
}

export async function getPatients(
  facilityId: string,
  params: ListPatientsParams = {},
): Promise<PaginatedList<PatientListItem>> {
  const { data } = await apiClient.get<PaginatedList<PatientListItem>>(
    '/admin/patients',
    {
      params: withFacility(facilityId, params),
      // status[] the way the platform sends it; the DTO accepts an array.
      paramsSerializer: { indexes: null },
    },
  );
  return data;
}

export async function getPatientDetail(
  facilityId: string,
  childId: string,
): Promise<PatientDetail> {
  const { data } = await apiClient.get<PatientDetail>(
    `/admin/patients/${childId}`,
    {
      params: withFacility(facilityId),
    },
  );
  return data;
}

export async function updatePatientStatus(
  facilityId: string,
  childId: string,
  status: ClinicStatus,
): Promise<{ id: string; firstName: string; clinicStatus: ClinicStatus }> {
  const { data } = await apiClient.patch(
    `/admin/patients/${childId}`,
    { status },
    { params: withFacility(facilityId) },
  );
  return data;
}

export async function assignTherapist(
  facilityId: string,
  childId: string,
  therapistId: string,
  opts?: { diagnosis?: string; notes?: string },
): Promise<AssignTherapistResult> {
  const { data } = await apiClient.post<AssignTherapistResult>(
    `/admin/patients/${childId}/assign`,
    { therapistId, ...opts },
    { params: withFacility(facilityId) },
  );
  return data;
}

export async function getTherapistOptions(
  facilityId: string,
): Promise<TherapistOption[]> {
  const { data } = await apiClient.get<TherapistOption[]>(
    '/admin/patients/therapists',
    {
      params: withFacility(facilityId),
    },
  );
  return data;
}

export async function createWalkinPatient(
  facilityId: string,
  payload: CreateWalkinPatientPayload,
): Promise<WalkinPatientResult> {
  const { data } = await apiClient.post<WalkinPatientResult>(
    '/admin/patients',
    payload,
    {
      params: withFacility(facilityId),
    },
  );
  return data;
}

export async function getPatientOutcomeDetail(
  facilityId: string,
  childId: string,
): Promise<PatientOutcomeDetail> {
  const { data } = await apiClient.get<PatientOutcomeDetail>(
    `/admin/outcomes/patient/${childId}`,
    {
      params: withFacility(facilityId),
    },
  );
  return data;
}

// ── DocuSign consent forms (unscoped on the API; ADMIN/THERAPIST roles only) ──

export async function getPatientConsents(
  parentUserId: string,
): Promise<ConsentForm[]> {
  const { data } = await apiClient.get<ConsentForm[]>(
    `/consent/patient/${parentUserId}`,
  );
  return data;
}

export async function sendConsentForm(
  payload: SendConsentPayload,
): Promise<ConsentForm> {
  const { data } = await apiClient.post<ConsentForm>('/consent/send', payload);
  return data;
}
