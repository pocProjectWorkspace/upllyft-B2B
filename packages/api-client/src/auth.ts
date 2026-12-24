import type { User } from '@upllyft-b2b/types';
import {
  apiClient,
  setAuthToken,
  setRefreshToken,
  clearStoredTokens,
} from './client';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface MembershipStatus {
  hasActiveMemberships: boolean;
  hasSuspendedMemberships: boolean;
  hasDeactivatedMemberships: boolean;
  suspendedOrganizations: Array<{ name: string; slug: string }>;
  deactivatedOrganizations: Array<{ name: string; slug: string }>;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  membershipStatus?: MembershipStatus;
  message?: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

function storeTokens(accessToken: string, refreshToken: string) {
  setAuthToken(accessToken);
  setRefreshToken(refreshToken);
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
  storeTokens(data.accessToken, data.refreshToken);
  return data;
}

/**
 * There is no self-service registration in the organisations app: staff arrive by
 * invitation and create their account on the Upllyft hub. The hub's register page is
 * linked from `/accept-invitation`.
 */

export async function logout(): Promise<void> {
  // Best-effort tell the server (revoke refresh token, destroy session,
  // clear server-owned cookies). We send the refresh token in the body
  // so the server can revoke it even if our auth header is already stale.
  const refreshToken =
    (typeof window !== 'undefined' &&
      (document.cookie.match(/upllyft_refresh_token=([^;]+)/)?.[1] ||
        localStorage.getItem('upllyft_refresh_token'))) ||
    undefined;

  // Always clear local state FIRST so a hung or 401'd network call can't
  // leave the UI in a "still logged in" state.
  clearStoredTokens();

  try {
    await apiClient.post('/auth/logout', refreshToken ? { refreshToken } : {});
  } catch {
    // Ignore — local state is already cleared
  }
}

export async function refreshToken(token: string): Promise<RefreshResponse> {
  const { data } = await apiClient.post<RefreshResponse>('/auth/refresh', {
    refreshToken: token,
  });
  storeTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<User>('/auth/me');
  return data;
}

export async function forgotPassword(payload: {
  email: string;
  captcha?: string;
  captchaToken?: string;
}) {
  const { data } = await apiClient.post<{ message?: string }>(
    '/auth/forgot-password',
    payload,
  );
  return data;
}

export async function resetPassword(payload: {
  token: string;
  password: string;
}) {
  const { data } = await apiClient.post<{ message?: string }>(
    '/auth/reset-password',
    payload,
  );
  return data;
}
