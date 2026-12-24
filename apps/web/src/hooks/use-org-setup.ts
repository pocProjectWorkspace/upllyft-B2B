'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@upllyft-b2b/api-client';
import type {
  InviteOrgMemberPayload,
  OrgSetup,
  OrgSetupUpdate,
} from '@upllyft-b2b/types';
import {
  getOrgSetup,
  inviteOrgMember,
  myOrganizationsKey,
  orgKeys,
  submitOrgSetup,
  updateOrgSettings,
  updateOrgSetup,
  uploadOrgAsset,
} from '@/lib/api/organizations';

export function useOrgSetup(slug: string) {
  return useQuery({
    queryKey: orgKeys.setup(slug),
    queryFn: () => getOrgSetup(slug),
    enabled: !!slug,
  });
}

export function useUpdateOrgSetup(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: OrgSetupUpdate) => updateOrgSetup(slug, payload),
    // The server returns the full setup, including the recomputed `missing[]`.
    onSuccess: (next: OrgSetup) =>
      queryClient.setQueryData(orgKeys.setup(slug), next),
  });
}

export function useSubmitOrgSetup(slug: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: () => submitOrgSetup(slug),
    onSuccess: (next: OrgSetup) => {
      queryClient.setQueryData(orgKeys.setup(slug), next);
      // OrgProtect reads the org status from the membership list.
      queryClient.invalidateQueries({ queryKey: myOrganizationsKey(user?.id) });
      queryClient.invalidateQueries({ queryKey: orgKeys.detail(slug) });
    },
  });
}

/** Upload a logo, then persist its URL on the organisation; returns the URL. */
export function useUploadOrgLogo(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const { url } = await uploadOrgAsset(slug, 'logo', file);
      await updateOrgSettings(slug, { logo: url });
      return url;
    },
    onSuccess: (url) => {
      queryClient.setQueryData<OrgSetup | undefined>(
        orgKeys.setup(slug),
        (prev) =>
          prev ? { ...prev, profile: { ...prev.profile, logo: url } } : prev,
      );
      queryClient.invalidateQueries({ queryKey: orgKeys.detail(slug) });
    },
  });
}

export function useInviteOrgMember(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: InviteOrgMemberPayload) =>
      inviteOrgMember(slug, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orgKeys.setup(slug) });
      queryClient.invalidateQueries({ queryKey: orgKeys.members(slug) });
      queryClient.invalidateQueries({ queryKey: orgKeys.invitations(slug) });
    },
  });
}
