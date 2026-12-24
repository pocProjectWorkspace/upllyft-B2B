import { apiClient } from '@upllyft-b2b/api-client';
import type {
  MyOrgMembership,
  OrgInvitation,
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

// ── Invitations ─────────────────────────────────────────────────────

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
