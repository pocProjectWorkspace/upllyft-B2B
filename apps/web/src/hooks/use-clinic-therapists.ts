'use client';

import type {
  CreateTherapistPayload,
  ListTherapistsParams,
  ScheduleParams,
  SessionType,
  TherapistCredential,
  UpdateCredentialsPayload,
} from '@upllyft-b2b/types';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { clinicKeys } from '@/lib/api/clinic-patients';
import {
  createSessionType,
  createTherapist,
  deleteSessionType,
  deleteTherapistCredential,
  getConsolidatedSchedule,
  getTherapistCredentials,
  getTherapistDetail,
  getTherapistDirectory,
  getTherapistSchedule,
  getTherapistSessionTypes,
  therapistKeys,
  updateSessionType,
  updateTherapistCredentials,
  updateTherapistSchedule,
  uploadTherapistCredential,
  upsertSessionPricing,
} from '@/lib/api/clinic-therapists';

export function useTherapistDirectory(
  facilityId: string,
  params: ListTherapistsParams,
) {
  return useQuery({
    queryKey: therapistKeys.directory(facilityId, params),
    queryFn: () => getTherapistDirectory(facilityId, params),
    placeholderData: keepPreviousData,
  });
}

export function useTherapistDetail(facilityId: string, therapistId: string) {
  return useQuery({
    queryKey: therapistKeys.detail(facilityId, therapistId),
    queryFn: () => getTherapistDetail(facilityId, therapistId),
    enabled: !!therapistId,
  });
}

export function useTherapistWeekSchedule(
  facilityId: string,
  therapistId: string,
  range: { startDate: string; endDate: string },
  enabled: boolean,
) {
  return useQuery({
    queryKey: therapistKeys.schedule(facilityId, therapistId, range),
    queryFn: () => getTherapistSchedule(facilityId, therapistId, range),
    enabled: enabled && !!therapistId,
    placeholderData: keepPreviousData,
  });
}

export function useConsolidatedSchedule(
  facilityId: string,
  params: ScheduleParams,
) {
  return useQuery({
    queryKey: therapistKeys.consolidated(facilityId, params),
    queryFn: () => getConsolidatedSchedule(facilityId, params),
    placeholderData: keepPreviousData,
  });
}

export function useTherapistSessionTypes(
  facilityId: string,
  therapistUserId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: therapistKeys.sessionTypes(facilityId, therapistUserId),
    queryFn: () => getTherapistSessionTypes(facilityId, therapistUserId),
    enabled: enabled && !!therapistUserId,
  });
}

export function useCreateTherapist(facilityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTherapistPayload) =>
      createTherapist(facilityId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clinic', facilityId, 'therapists'] });
      qc.invalidateQueries({
        queryKey: clinicKeys.therapistOptions(facilityId),
      });
    },
  });
}

export function useUpdateTherapistCredentials(
  facilityId: string,
  therapistId: string,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateCredentialsPayload) =>
      updateTherapistCredentials(facilityId, therapistId, payload),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: therapistKeys.detail(facilityId, therapistId),
      });
      qc.invalidateQueries({ queryKey: ['clinic', facilityId, 'therapists'] });
      // Verification is what makes them assignable in the patients screens.
      qc.invalidateQueries({
        queryKey: clinicKeys.therapistOptions(facilityId),
      });
    },
  });
}

export function useUpdateTherapistSchedule(
  facilityId: string,
  therapistUserId: string,
  therapistId: string,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      slots: { dayOfWeek: number; startTime: string; endTime: string }[],
    ) => updateTherapistSchedule(facilityId, therapistUserId, slots),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: therapistKeys.detail(facilityId, therapistId),
      });
      qc.invalidateQueries({ queryKey: ['clinic', facilityId, 'therapists'] });
    },
  });
}

export interface SessionTypeDraft {
  /** Existing session type id; undefined for a new one. */
  id?: string;
  name: string;
  description: string;
  duration: number;
  defaultPrice: number;
  /** Empty string = no override. */
  overridePrice: string;
  currency: string;
}

/**
 * The platform saves session types as a sequential diff against what was loaded:
 * soft-delete removed ids, PATCH existing, POST new, then POST pricing for any
 * override. Kept as one mutation so the tab refreshes once.
 */
export function useSaveSessionTypes(
  facilityId: string,
  therapistUserId: string,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      drafts,
      original,
    }: {
      drafts: SessionTypeDraft[];
      original: SessionType[];
    }) => {
      const currentIds = new Set(drafts.filter((d) => d.id).map((d) => d.id!));
      for (const o of original) {
        if (!currentIds.has(o.id))
          await deleteSessionType(facilityId, therapistUserId, o.id);
      }
      for (const d of drafts) {
        let id = d.id;
        if (id) {
          await updateSessionType(facilityId, therapistUserId, id, {
            name: d.name,
            description: d.description || undefined,
            duration: d.duration,
            defaultPrice: d.defaultPrice,
          });
        } else {
          const created = await createSessionType(facilityId, therapistUserId, {
            name: d.name,
            description: d.description || undefined,
            duration: d.duration,
            defaultPrice: d.defaultPrice,
            currency: d.currency,
          });
          id = created.id;
        }
        if (d.overridePrice !== '') {
          await upsertSessionPricing(facilityId, therapistUserId, {
            sessionTypeId: id,
            basePrice: parseFloat(d.overridePrice),
            currency: d.currency,
          });
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: therapistKeys.sessionTypes(facilityId, therapistUserId),
      });
    },
  });
}

// ── Credential documents (platform staff only) ──

export function useTherapistCredentials(therapistId: string, enabled: boolean) {
  return useQuery({
    queryKey: therapistKeys.credentials(therapistId),
    queryFn: () => getTherapistCredentials(therapistId),
    enabled: enabled && !!therapistId,
  });
}

export function useUploadTherapistCredential(therapistId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) =>
      uploadTherapistCredential(therapistId, form),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: therapistKeys.credentials(therapistId),
      }),
  });
}

export function useDeleteTherapistCredential(therapistId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (credentialId: string) =>
      deleteTherapistCredential(therapistId, credentialId),
    onSuccess: (_, credentialId) => {
      qc.setQueryData<TherapistCredential[]>(
        therapistKeys.credentials(therapistId),
        (prev) => (prev ?? []).filter((c) => c.id !== credentialId),
      );
    },
  });
}
