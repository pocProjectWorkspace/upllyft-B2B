'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveOrgMember,
  deactivateOrgMember,
  getOrgInvitations,
  getOrgMembers,
  orgKeys,
  reactivateOrgMember,
  revokeOrgInvitation,
  suspendOrgMember,
} from '@/lib/api/organizations';

export function useOrgMembers(slug: string) {
  return useQuery({
    queryKey: orgKeys.members(slug),
    queryFn: () => getOrgMembers(slug),
    enabled: !!slug,
  });
}

export function useOrgInvitations(slug: string, enabled = true) {
  return useQuery({
    queryKey: orgKeys.invitations(slug),
    queryFn: () => getOrgInvitations(slug),
    enabled: !!slug && enabled,
    select: (list) => list.filter((inv) => inv.status === 'PENDING'),
  });
}

export type OrgMemberAction =
  'approve' | 'reject' | 'suspend' | 'deactivate' | 'reactivate';

export function useOrgMemberActions(slug: string) {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: orgKeys.members(slug) });
    queryClient.invalidateQueries({ queryKey: orgKeys.invitations(slug) });
    queryClient.invalidateQueries({ queryKey: orgKeys.stats(slug) });
    queryClient.invalidateQueries({ queryKey: orgKeys.setup(slug) });
  };

  const act = useMutation({
    mutationFn: async ({
      action,
      memberId,
      reason,
    }: {
      action: OrgMemberAction;
      memberId: string;
      reason?: string;
    }) => {
      switch (action) {
        case 'approve':
          return approveOrgMember(slug, memberId, true);
        case 'reject':
          return approveOrgMember(slug, memberId, false);
        case 'suspend':
          return suspendOrgMember(slug, memberId, reason);
        case 'deactivate':
          return deactivateOrgMember(slug, memberId, reason);
        case 'reactivate':
          return reactivateOrgMember(slug, memberId);
      }
    },
    onSuccess: invalidate,
  });

  const revokeInvitation = useMutation({
    mutationFn: (invitationId: string) => revokeOrgInvitation(invitationId),
    onSuccess: invalidate,
  });

  return { act, revokeInvitation };
}
