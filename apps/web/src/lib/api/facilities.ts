import { apiClient } from '@upllyft-b2b/api-client';
import type {
  AddFacilityMemberPayload,
  AddRosterChildPayload,
  CreateFacilityPayload,
  CreateRoomPayload,
  FacilityDetail,
  FacilityMember,
  FacilityRole,
  FacilitySummary,
  OnboardNurseryPayload,
  OnboardNurseryResult,
  Room,
  RosterChild,
  UpdateFacilityPayload,
} from '@upllyft-b2b/types';

export const facilityKeys = {
  /** Not per-org: GET /facilities returns every site the caller staffs. */
  mine: () => ['facilities', 'mine'] as const,
  detail: (facilityId: string) => ['facilities', facilityId] as const,
  rooms: (facilityId: string) => ['facilities', facilityId, 'rooms'] as const,
  members: (facilityId: string) =>
    ['facilities', facilityId, 'members'] as const,
  roster: (facilityId: string) => ['facilities', facilityId, 'roster'] as const,
};

/** Facilities the current user staffs (all of them for platform admins). Filter by organizationId. */
export async function getMyFacilities(): Promise<FacilitySummary[]> {
  const { data } = await apiClient.get<FacilitySummary[]>('/facilities');
  return data;
}

export async function getFacility(facilityId: string): Promise<FacilityDetail> {
  const { data } = await apiClient.get<FacilityDetail>(
    `/facilities/${facilityId}`,
  );
  return data;
}

export async function createFacility(
  payload: CreateFacilityPayload,
): Promise<FacilitySummary> {
  const { data } = await apiClient.post<FacilitySummary>(
    '/facilities',
    payload,
  );
  return data;
}

export async function updateFacility(
  facilityId: string,
  payload: UpdateFacilityPayload,
): Promise<FacilityDetail> {
  const { data } = await apiClient.patch<FacilityDetail>(
    `/facilities/${facilityId}`,
    payload,
  );
  return data;
}

/** Platform admin: organisation + first site + admin in one action. */
export async function onboardNursery(
  payload: OnboardNurseryPayload,
): Promise<OnboardNurseryResult> {
  const { data } = await apiClient.post<OnboardNurseryResult>(
    '/facilities/onboard',
    payload,
  );
  return data;
}

// ── Rooms ───────────────────────────────────────────────────────────

export async function getRooms(facilityId: string): Promise<Room[]> {
  const { data } = await apiClient.get<Room[]>(
    `/facilities/${facilityId}/rooms`,
  );
  return data;
}

export async function createRoom(
  facilityId: string,
  payload: CreateRoomPayload,
): Promise<Room> {
  const { data } = await apiClient.post<Room>(
    `/facilities/${facilityId}/rooms`,
    payload,
  );
  return data;
}

export async function updateRoom(
  facilityId: string,
  roomId: string,
  payload: Partial<CreateRoomPayload>,
): Promise<Room> {
  const { data } = await apiClient.patch<Room>(
    `/facilities/${facilityId}/rooms/${roomId}`,
    payload,
  );
  return data;
}

export async function deleteRoom(
  facilityId: string,
  roomId: string,
): Promise<void> {
  await apiClient.delete(`/facilities/${facilityId}/rooms/${roomId}`);
}

// ── Staff ───────────────────────────────────────────────────────────

export async function getFacilityMembers(
  facilityId: string,
): Promise<FacilityMember[]> {
  const { data } = await apiClient.get<FacilityMember[]>(
    `/facilities/${facilityId}/members`,
  );
  return data;
}

export async function addFacilityMember(
  facilityId: string,
  payload: AddFacilityMemberPayload,
): Promise<Pick<FacilityMember, 'id' | 'role' | 'status'>> {
  const { data } = await apiClient.post(
    `/facilities/${facilityId}/members`,
    payload,
  );
  return data;
}

export async function updateFacilityMember(
  facilityId: string,
  memberId: string,
  role: FacilityRole,
): Promise<Pick<FacilityMember, 'id' | 'role' | 'status'>> {
  const { data } = await apiClient.patch(
    `/facilities/${facilityId}/members/${memberId}`,
    { role },
  );
  return data;
}

export async function removeFacilityMember(
  facilityId: string,
  memberId: string,
): Promise<void> {
  await apiClient.delete(`/facilities/${facilityId}/members/${memberId}`);
}

// ── Roster (children affiliated to a facility) ──────────────────────

export async function getRoster(facilityId: string): Promise<RosterChild[]> {
  const { data } = await apiClient.get<RosterChild[]>(
    `/facilities/${facilityId}/roster`,
  );
  return data;
}

export async function addRosterChild(
  facilityId: string,
  payload: AddRosterChildPayload,
) {
  const { data } = await apiClient.post(
    `/facilities/${facilityId}/roster`,
    payload,
  );
  return data;
}

export async function updateRosterPlacement(
  facilityId: string,
  affiliationId: string,
  payload: { roomId?: string | null; keyworkerId?: string | null },
) {
  const { data } = await apiClient.patch(
    `/facilities/${facilityId}/roster/${affiliationId}`,
    payload,
  );
  return data;
}

export async function requestScreeningConsent(
  facilityId: string,
  affiliationId: string,
) {
  await apiClient.post(
    `/facilities/${facilityId}/roster/${affiliationId}/request-screening-consent`,
  );
}

export async function resendClaim(facilityId: string, affiliationId: string) {
  await apiClient.post(
    `/facilities/${facilityId}/roster/${affiliationId}/resend-claim`,
  );
}

export async function endEnrolment(facilityId: string, affiliationId: string) {
  await apiClient.delete(`/facilities/${facilityId}/roster/${affiliationId}`);
}
