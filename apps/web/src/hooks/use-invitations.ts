'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@upllyft-b2b/api-client';
import {
  acceptInvitation,
  declineInvitation,
  getMyInvitations,
  invitationKeys,
  myOrganizationsKey,
} from '@/lib/api/organizations';

export function useMyInvitations(enabled = true) {
  return useQuery({
    queryKey: invitationKeys.mine(),
    queryFn: getMyInvitations,
    enabled,
    select: (list) => list.filter((inv) => inv.status === 'PENDING'),
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: acceptInvitation,
    onSuccess: () => {
      // Membership just changed; the resolver and OrgProtect read this key.
      queryClient.invalidateQueries({ queryKey: myOrganizationsKey(user?.id) });
      queryClient.invalidateQueries({ queryKey: invitationKeys.mine() });
    },
  });
}

export function useDeclineInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: declineInvitation,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: invitationKeys.mine() }),
  });
}
