'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  OnboardNurseryPayload,
  ReviewOrganizationPayload,
} from '@upllyft-b2b/types';
import {
  adminKeys,
  createOrganization,
  getOrganizations,
  resendOrganizationInvite,
  reviewOrganization,
} from '@/lib/api/admin';
import { facilityKeys, onboardNursery } from '@/lib/api/facilities';

export function useAdminOrganizations(enabled = true) {
  return useQuery({
    queryKey: adminKeys.organizations(),
    queryFn: getOrganizations,
    enabled,
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOrganization,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminKeys.organizations() }),
  });
}

export function useReviewOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: ReviewOrganizationPayload & { id: string }) =>
      reviewOrganization(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminKeys.organizations() }),
  });
}

export function useResendOrganizationInvite() {
  return useMutation({ mutationFn: resendOrganizationInvite });
}

export function useOnboardNursery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: OnboardNurseryPayload) => onboardNursery(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.organizations() });
      queryClient.invalidateQueries({ queryKey: facilityKeys.mine() });
    },
  });
}
