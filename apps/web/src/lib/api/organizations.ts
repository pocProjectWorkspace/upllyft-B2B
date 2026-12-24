import { apiClient } from '@upllyft-b2b/api-client';
import type {
  InviteOrgMemberPayload,
  OrgRosterRow,
  MyOrgMembership,
  Organization,
  OrgInvitation,
  OrgMember,
  OrgSetup,
  OrgSetupUpdate,
  OrgStats,
  UpdateOrgSettingsPayload,
  VerifiedInvitation,
} from '@upllyft-b2b/types';

// ── Query keys ──────────────────────────────────────────────────────

/**
 * Shared TanStack Query key for `getMyOrganizations`. The "/" resolver and
 * `OrgProtect` read the same cache entry, so landing in the org workspace after
 * login costs one `/organizations/my` call instead of two.
 */
export const myOrganizationsKey = (userId: string | undefined) =>
  ['organizations', 'my', userId] as const;

/**
 * Query keys for one org's workspace. The layout (sidebar/theme) and the overview
 * read the same `detail` entry, so the org is fetched once, not once per component.
 */
export const orgKeys = {
  all: (slug: string) => ['org', slug] as const,
  detail: (slug: string) => ['org', slug, 'detail'] as const,
  stats: (slug: string) => ['org', slug, 'stats'] as const,
  setup: (slug: string) => ['org', slug, 'setup'] as const,
  members: (slug: string) => ['org', slug, 'members'] as const,
  children: (slug: string) => ['org', slug, 'children'] as const,
  invitations: (slug: string) => ['org', slug, 'invitations'] as const,
};

export const invitationKeys = {
  mine: () => ['invitations', 'my'] as const,
  verify: (token: string) => ['invitations', 'verify', token] as const,
};

// ── Membership ──────────────────────────────────────────────────────

/** Organisations the signed-in user belongs to, with their role in each. */
export async function getMyOrganizations(): Promise<MyOrgMembership[]> {
  const { data } = await apiClient.get<MyOrgMembership[]>('/organizations/my');
  return data;
}

/** The org a user lands in: the one they administer, else the first active one. */
export function primaryOrganization(orgs: MyOrgMembership[] | undefined) {
  const active = orgs?.filter((m) => m.status === 'ACTIVE') ?? [];
  return active.find((m) => m.role === 'ADMIN') ?? active[0];
}

// ── Organisation ────────────────────────────────────────────────────

export async function getOrganization(slug: string): Promise<Organization> {
  const { data } = await apiClient.get<Organization>(`/organizations/${slug}`);
  return data;
}

export async function getOrganizationStats(slug: string): Promise<OrgStats> {
  const { data } = await apiClient.get<OrgStats>(
    `/organizations/${slug}/stats`,
  );
  return data;
}

export async function updateOrgSettings(
  slug: string,
  payload: UpdateOrgSettingsPayload,
): Promise<Organization> {
  const { data } = await apiClient.patch<Organization>(
    `/organizations/${slug}/settings`,
    payload,
  );
  return data;
}

export async function uploadOrgAsset(
  slug: string,
  type: 'logo' | 'banner',
  file: File,
): Promise<{ url: string }> {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('type', type);
  const { data } = await apiClient.post<{ url: string }>(
    `/organizations/${slug}/asset`,
    fd,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  );
  return data;
}

// ── Children (organisation-wide roster) ─────────────────────────────

/**
 * Every child affiliated to any of the organisation's sites (platform PR #93).
 * Same row shape as a facility roster plus `facilityId` / `facilityName`.
 * `?facilityId=` narrows to one site.
 */
export async function getOrgChildren(
  slug: string,
  facilityId?: string,
): Promise<OrgRosterRow[]> {
  const { data } = await apiClient.get<OrgRosterRow[]>(
    `/organizations/${slug}/children`,
    { params: facilityId ? { facilityId } : undefined },
  );
  return data;
}

// ── Setup wizard ────────────────────────────────────────────────────

export async function getOrgSetup(slug: string): Promise<OrgSetup> {
  const { data } = await apiClient.get<OrgSetup>(
    `/organizations/${slug}/setup`,
  );
  return data;
}

export async function updateOrgSetup(
  slug: string,
  payload: OrgSetupUpdate,
): Promise<OrgSetup> {
  // The logo is saved through the asset upload + settings endpoints, not the setup PATCH.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { logo: _logo, ...body } = payload;
  const { data } = await apiClient.patch<OrgSetup>(
    `/organizations/${slug}/setup`,
    body,
  );
  return data;
}

export async function submitOrgSetup(slug: string): Promise<OrgSetup> {
  const { data } = await apiClient.post<OrgSetup>(
    `/organizations/${slug}/setup/submit`,
  );
  return data;
}

// ── Members ─────────────────────────────────────────────────────────

export async function getOrgMembers(slug: string): Promise<OrgMember[]> {
  const { data } = await apiClient.get<OrgMember[]>(
    `/organizations/${slug}/members`,
  );
  return data;
}

export async function getOrgInvitations(
  slug: string,
): Promise<OrgInvitation[]> {
  const { data } = await apiClient.get<OrgInvitation[]>(
    `/organizations/${slug}/invitations`,
  );
  return data;
}

export async function inviteOrgMember(
  slug: string,
  payload: InviteOrgMemberPayload,
): Promise<void> {
  await apiClient.post(`/organizations/${slug}/members`, payload);
}

export async function revokeOrgInvitation(invitationId: string): Promise<void> {
  await apiClient.delete(`/organizations/invitations/${invitationId}`);
}

export async function suspendOrgMember(
  slug: string,
  memberId: string,
  reason?: string,
) {
  await apiClient.post(`/organizations/${slug}/members/${memberId}/suspend`, {
    reason,
  });
}

export async function deactivateOrgMember(
  slug: string,
  memberId: string,
  reason?: string,
) {
  await apiClient.post(
    `/organizations/${slug}/members/${memberId}/deactivate`,
    { reason },
  );
}

export async function reactivateOrgMember(slug: string, memberId: string) {
  await apiClient.post(`/organizations/${slug}/members/${memberId}/reactivate`);
}

export async function approveOrgMember(
  slug: string,
  memberId: string,
  approve: boolean,
) {
  await apiClient.post(`/organizations/${slug}/members/${memberId}/approve`, {
    approve,
  });
}

// ── Invitations (the signed-in user's own) ──────────────────────────

/** Public: what an invitation link points at, before the user signs in. */
export async function verifyInvitation(
  token: string,
): Promise<VerifiedInvitation> {
  const { data } = await apiClient.get<VerifiedInvitation>(
    `/organizations/invitations/verify/${encodeURIComponent(token)}`,
  );
  return data;
}

export async function getMyInvitations(): Promise<OrgInvitation[]> {
  const { data } = await apiClient.get<OrgInvitation[]>(
    '/organizations/invitations/my',
  );
  return data;
}

/** `nextPath` is set when the user should go somewhere specific (a founding admin → setup). */
export async function acceptInvitation(
  token: string,
): Promise<{ nextPath: string | null }> {
  const { data } = await apiClient.post<{ nextPath?: string | null }>(
    '/organizations/invitations/accept',
    { token },
  );
  return { nextPath: data?.nextPath ?? null };
}

export async function declineInvitation(token: string): Promise<void> {
  await apiClient.post('/organizations/invitations/decline', { token });
}
