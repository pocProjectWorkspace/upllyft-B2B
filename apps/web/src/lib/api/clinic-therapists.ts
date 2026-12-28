import { apiClient } from '@upllyft-b2b/api-client';
import type {
  ConsolidatedSchedule,
  CreateSessionTypePayload,
  CreateTherapistPayload,
  CreateTherapistResult,
  ListTherapistsParams,
  ScheduleAppointment,
  ScheduleParams,
  SessionType,
  TherapistCredential,
  TherapistDetail,
  TherapistListItem,
  UpdateCredentialsPayload,
  UpdateSessionTypePayload,
  UpsertSessionPricingPayload,
} from '@upllyft-b2b/types';

/**
 * Clinic therapists, ported from the platform's `clinic/lib/admin-api.ts`.
 *
 * Two id spaces, as on the platform: the directory, detail, schedule and licence
 * routes take the **TherapistProfile id**; the `/admin/clinic/therapists/:id/*`
 * management routes (availability, session types, pricing) take the **User id**
 * (`TherapistDetail.userId`). Every call carries `facilityId` (platform PR #95).
 *
 * Keys share the `['clinic', facilityId, …]` prefix with `clinicKeys` so
 * `clinicKeys.all(facilityId)` invalidates the whole workspace.
 */
export const therapistKeys = {
  directory: (facilityId: string, params: ListTherapistsParams) =>
    ['clinic', facilityId, 'therapists', params] as const,
  detail: (facilityId: string, therapistId: string) =>
    ['clinic', facilityId, 'therapist', therapistId] as const,
  schedule: (
    facilityId: string,
    therapistId: string,
    range: { startDate: string; endDate: string },
  ) =>
    [
      'clinic',
      facilityId,
      'therapist',
      therapistId,
      'schedule',
      range,
    ] as const,
  consolidated: (facilityId: string, params: ScheduleParams) =>
    ['clinic', facilityId, 'schedule', params] as const,
  sessionTypes: (facilityId: string, therapistUserId: string) =>
    [
      'clinic',
      facilityId,
      'therapist-user',
      therapistUserId,
      'session-types',
    ] as const,
  /** Platform-staff endpoint, not facility-scoped. */
  credentials: (therapistId: string) =>
    ['therapist-credentials', therapistId] as const,
};

const withFacility = <T extends object>(facilityId: string, params?: T) => ({
  facilityId,
  ...(params ?? {}),
});

// ── Directory (`/admin/therapists`) ──

export async function getTherapistDirectory(
  facilityId: string,
  params: ListTherapistsParams = {},
): Promise<TherapistListItem[]> {
  const { data } = await apiClient.get<TherapistListItem[]>(
    '/admin/therapists',
    {
      params: withFacility(facilityId, params),
    },
  );
  return data;
}

export async function getTherapistDetail(
  facilityId: string,
  therapistId: string,
): Promise<TherapistDetail> {
  const { data } = await apiClient.get<TherapistDetail>(
    `/admin/therapists/${therapistId}`,
    {
      params: withFacility(facilityId),
    },
  );
  return data;
}

export async function getTherapistSchedule(
  facilityId: string,
  therapistId: string,
  range: { startDate: string; endDate: string },
): Promise<ScheduleAppointment[]> {
  const { data } = await apiClient.get<ScheduleAppointment[]>(
    `/admin/therapists/${therapistId}/schedule`,
    { params: withFacility(facilityId, range) },
  );
  return data;
}

export async function getConsolidatedSchedule(
  facilityId: string,
  params: ScheduleParams,
): Promise<ConsolidatedSchedule> {
  const { data } = await apiClient.get<ConsolidatedSchedule>(
    '/admin/therapists/schedule',
    {
      params: withFacility(facilityId, params),
    },
  );
  return data;
}

/** Verifying a licence is what makes a therapist assignable. */
export async function updateTherapistCredentials(
  facilityId: string,
  therapistId: string,
  payload: UpdateCredentialsPayload,
): Promise<TherapistDetail> {
  const { data } = await apiClient.patch<TherapistDetail>(
    `/admin/therapists/${therapistId}/credentials`,
    payload,
    { params: withFacility(facilityId) },
  );
  return data;
}

// ── Management (`/admin/clinic/therapists`, User id) ──

export async function createTherapist(
  facilityId: string,
  payload: CreateTherapistPayload,
): Promise<CreateTherapistResult> {
  const { data } = await apiClient.post<CreateTherapistResult>(
    '/admin/clinic/therapists',
    payload,
    { params: withFacility(facilityId) },
  );
  return data;
}

export async function updateTherapistSchedule(
  facilityId: string,
  therapistUserId: string,
  availability: { dayOfWeek: number; startTime: string; endTime: string }[],
): Promise<{ success: boolean; slotsSet: number }> {
  const { data } = await apiClient.patch(
    `/admin/clinic/therapists/${therapistUserId}/schedule`,
    { availability },
    { params: withFacility(facilityId) },
  );
  return data;
}

export async function getTherapistSessionTypes(
  facilityId: string,
  therapistUserId: string,
): Promise<SessionType[]> {
  const { data } = await apiClient.get<SessionType[]>(
    `/admin/clinic/therapists/${therapistUserId}/session-types`,
    { params: withFacility(facilityId) },
  );
  return data;
}

export async function createSessionType(
  facilityId: string,
  therapistUserId: string,
  payload: CreateSessionTypePayload,
): Promise<SessionType> {
  const { data } = await apiClient.post<SessionType>(
    `/admin/clinic/therapists/${therapistUserId}/session-types`,
    payload,
    { params: withFacility(facilityId) },
  );
  return data;
}

export async function updateSessionType(
  facilityId: string,
  therapistUserId: string,
  sessionTypeId: string,
  payload: UpdateSessionTypePayload,
): Promise<SessionType> {
  const { data } = await apiClient.patch<SessionType>(
    `/admin/clinic/therapists/${therapistUserId}/session-types/${sessionTypeId}`,
    payload,
    { params: withFacility(facilityId) },
  );
  return data;
}

/** Soft delete: the API sets `isActive: false`. */
export async function deleteSessionType(
  facilityId: string,
  therapistUserId: string,
  sessionTypeId: string,
): Promise<void> {
  await apiClient.delete(
    `/admin/clinic/therapists/${therapistUserId}/session-types/${sessionTypeId}`,
    { params: withFacility(facilityId) },
  );
}

export async function upsertSessionPricing(
  facilityId: string,
  therapistUserId: string,
  payload: UpsertSessionPricingPayload,
): Promise<void> {
  await apiClient.post(
    `/admin/clinic/therapists/${therapistUserId}/pricing`,
    payload,
    {
      params: withFacility(facilityId),
    },
  );
}

// ── Credential documents (`/admin/therapists/:id/credentials`, platform ADMIN only, unscoped) ──

export async function getTherapistCredentials(
  therapistId: string,
): Promise<TherapistCredential[]> {
  const { data } = await apiClient.get<TherapistCredential[]>(
    `/admin/therapists/${therapistId}/credentials`,
  );
  return data;
}

export async function uploadTherapistCredential(
  therapistId: string,
  form: FormData,
): Promise<TherapistCredential> {
  const { data } = await apiClient.post<TherapistCredential>(
    `/admin/therapists/${therapistId}/credentials`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

export async function getCredentialDownloadUrl(
  therapistId: string,
  credentialId: string,
): Promise<{ url: string; expiresIn: number }> {
  const { data } = await apiClient.get(
    `/admin/therapists/${therapistId}/credentials/${credentialId}/download`,
  );
  return data;
}

export async function deleteTherapistCredential(
  therapistId: string,
  credentialId: string,
): Promise<void> {
  await apiClient.delete(
    `/admin/therapists/${therapistId}/credentials/${credentialId}`,
  );
}
