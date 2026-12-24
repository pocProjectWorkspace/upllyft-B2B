'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AddFacilityMemberPayload,
  AddRosterChildPayload,
  CreateFacilityPayload,
  CreateRoomPayload,
  FacilityRole,
  UpdateFacilityPayload,
} from '@upllyft-b2b/types';
import {
  addFacilityMember,
  addRosterChild,
  createFacility,
  createRoom,
  deleteRoom,
  endEnrolment,
  facilityKeys,
  getFacility,
  getFacilityMembers,
  getRooms,
  getRoster,
  removeFacilityMember,
  requestScreeningConsent,
  resendClaim,
  updateFacility,
  updateFacilityMember,
  updateRoom,
  updateRosterPlacement,
} from '@/lib/api/facilities';

export function useFacility(facilityId: string) {
  return useQuery({
    queryKey: facilityKeys.detail(facilityId),
    queryFn: () => getFacility(facilityId),
    enabled: !!facilityId,
  });
}

export function useRooms(facilityId: string, enabled = true) {
  return useQuery({
    queryKey: facilityKeys.rooms(facilityId),
    queryFn: () => getRooms(facilityId),
    enabled: !!facilityId && enabled,
  });
}

export function useFacilityMembers(facilityId: string, enabled = true) {
  return useQuery({
    queryKey: facilityKeys.members(facilityId),
    queryFn: () => getFacilityMembers(facilityId),
    enabled: !!facilityId && enabled,
  });
}

export function useRoster(facilityId: string, enabled = true) {
  return useQuery({
    queryKey: facilityKeys.roster(facilityId),
    queryFn: () => getRoster(facilityId),
    enabled: !!facilityId && enabled,
  });
}

/* ------------------------------------------------------------------ */

export function useCreateFacility() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFacilityPayload) => createFacility(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: facilityKeys.mine() }),
  });
}

export function useUpdateFacility(facilityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateFacilityPayload) =>
      updateFacility(facilityId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: facilityKeys.detail(facilityId),
      });
      queryClient.invalidateQueries({ queryKey: facilityKeys.mine() });
    },
  });
}

function useFacilityInvalidator(
  facilityId: string,
  ...extra: readonly (readonly unknown[])[]
) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({
      queryKey: facilityKeys.detail(facilityId),
    });
    queryClient.invalidateQueries({ queryKey: facilityKeys.mine() });
    for (const key of extra) queryClient.invalidateQueries({ queryKey: key });
  };
}

export function useRoomMutations(facilityId: string) {
  const invalidate = useFacilityInvalidator(
    facilityId,
    facilityKeys.rooms(facilityId),
  );
  const create = useMutation({
    mutationFn: (payload: CreateRoomPayload) => createRoom(facilityId, payload),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({
      roomId,
      ...payload
    }: Partial<CreateRoomPayload> & { roomId: string }) =>
      updateRoom(facilityId, roomId, payload),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (roomId: string) => deleteRoom(facilityId, roomId),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}

export function useStaffMutations(facilityId: string) {
  const invalidate = useFacilityInvalidator(
    facilityId,
    facilityKeys.members(facilityId),
  );
  const add = useMutation({
    mutationFn: (payload: AddFacilityMemberPayload) =>
      addFacilityMember(facilityId, payload),
    onSuccess: invalidate,
  });
  const changeRole = useMutation({
    mutationFn: ({
      memberId,
      role,
    }: {
      memberId: string;
      role: FacilityRole;
    }) => updateFacilityMember(facilityId, memberId, role),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (memberId: string) =>
      removeFacilityMember(facilityId, memberId),
    onSuccess: invalidate,
  });
  return { add, changeRole, remove };
}

export function useRosterMutations(facilityId: string) {
  const invalidate = useFacilityInvalidator(
    facilityId,
    facilityKeys.roster(facilityId),
  );
  const add = useMutation({
    mutationFn: (payload: AddRosterChildPayload) =>
      addRosterChild(facilityId, payload),
    onSuccess: invalidate,
  });
  const place = useMutation({
    mutationFn: ({
      affiliationId,
      ...payload
    }: {
      affiliationId: string;
      roomId?: string | null;
      keyworkerId?: string | null;
    }) => updateRosterPlacement(facilityId, affiliationId, payload),
    onSuccess: invalidate,
  });
  const requestScreening = useMutation({
    mutationFn: (affiliationId: string) =>
      requestScreeningConsent(facilityId, affiliationId),
    onSuccess: invalidate,
  });
  const resendClaimLink = useMutation({
    mutationFn: (affiliationId: string) =>
      resendClaim(facilityId, affiliationId),
  });
  const end = useMutation({
    mutationFn: (affiliationId: string) =>
      endEnrolment(facilityId, affiliationId),
    onSuccess: invalidate,
  });
  return { add, place, requestScreening, resendClaimLink, end };
}
