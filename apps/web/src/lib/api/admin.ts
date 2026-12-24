import { apiClient } from '@upllyft-b2b/api-client';
import type {
  AdminOrganization,
  CreateOrganizationPayload,
  ReviewOrganizationPayload,
} from '@upllyft-b2b/types';

export const adminKeys = {
  organizations: () => ['admin', 'organizations'] as const,
};

/** Platform admin: every organisation with its lifecycle status and admin. */
export async function getOrganizations(): Promise<AdminOrganization[]> {
  const { data } = await apiClient.get<AdminOrganization[]>('/organizations');
  return data;
}

/** Creates the org at INVITED and emails `adminEmail` an admin invitation. */
export async function createOrganization(
  payload: CreateOrganizationPayload,
): Promise<AdminOrganization> {
  const { data } = await apiClient.post<AdminOrganization>(
    '/organizations',
    payload,
  );
  return data;
}

export async function reviewOrganization(
  id: string,
  payload: ReviewOrganizationPayload,
): Promise<AdminOrganization> {
  const { data } = await apiClient.post<AdminOrganization>(
    `/organizations/admin/${id}/review`,
    payload,
  );
  return data;
}

export async function resendOrganizationInvite(
  id: string,
): Promise<{ email: string }> {
  const { data } = await apiClient.post<{ email: string }>(
    `/organizations/admin/${id}/resend-invite`,
  );
  return data;
}
