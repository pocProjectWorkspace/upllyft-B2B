'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  ClinicStatus,
  CreateWalkinPatientPayload,
  ListPatientsParams,
  PatientDetail,
  SendConsentPayload,
} from '@upllyft-b2b/types';
import {
  assignTherapist,
  clinicKeys,
  createWalkinPatient,
  getPatientConsents,
  getPatientDetail,
  getPatientOutcomeDetail,
  getPatients,
  getTherapistOptions,
  sendConsentForm,
  updatePatientStatus,
} from '@/lib/api/clinic-patients';

export function usePatients(facilityId: string, params: ListPatientsParams) {
  return useQuery({
    queryKey: clinicKeys.patients(facilityId, params),
    queryFn: () => getPatients(facilityId, params),
    enabled: !!facilityId,
    placeholderData: keepPreviousData,
  });
}

export function useTherapistOptions(facilityId: string, enabled = true) {
  return useQuery({
    queryKey: clinicKeys.therapistOptions(facilityId),
    queryFn: () => getTherapistOptions(facilityId),
    enabled: !!facilityId && enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePatientDetail(facilityId: string, childId: string) {
  return useQuery({
    queryKey: clinicKeys.patientDetail(facilityId, childId),
    queryFn: () => getPatientDetail(facilityId, childId),
    enabled: !!facilityId && !!childId,
  });
}

/** Outcome data is only fetched once the tab is first selected. */
export function usePatientOutcome(
  facilityId: string,
  childId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: clinicKeys.patientOutcome(facilityId, childId),
    queryFn: () => getPatientOutcomeDetail(facilityId, childId),
    enabled: !!facilityId && !!childId && enabled,
  });
}

export function useUpdatePatientStatus(facilityId: string, childId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: ClinicStatus) =>
      updatePatientStatus(facilityId, childId, status),
    onSuccess: (updated) => {
      queryClient.setQueryData<PatientDetail | undefined>(
        clinicKeys.patientDetail(facilityId, childId),
        (prev) =>
          prev ? { ...prev, clinicStatus: updated.clinicStatus } : prev,
      );
      // The list shows the status too (the platform forgot this invalidation).
      queryClient.invalidateQueries({
        queryKey: [...clinicKeys.all(facilityId), 'patients'],
      });
    },
  });
}

export function useAssignTherapist(facilityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      childId,
      therapistId,
      opts,
    }: {
      childId: string;
      therapistId: string;
      opts?: { diagnosis?: string; notes?: string };
    }) => assignTherapist(facilityId, childId, therapistId, opts),
    onSuccess: (_result, { childId }) => {
      queryClient.invalidateQueries({
        queryKey: clinicKeys.patientDetail(facilityId, childId),
      });
      queryClient.invalidateQueries({
        queryKey: [...clinicKeys.all(facilityId), 'patients'],
      });
    },
  });
}

export function useCreateWalkinPatient(facilityId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateWalkinPatientPayload) =>
      createWalkinPatient(facilityId, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [...clinicKeys.all(facilityId), 'patients'],
      }),
  });
}

export function usePatientConsents(parentUserId: string | null | undefined) {
  return useQuery({
    queryKey: clinicKeys.consents(parentUserId ?? 'none'),
    queryFn: () => getPatientConsents(parentUserId as string),
    enabled: !!parentUserId,
    retry: false,
  });
}

export function useSendConsentForm(parentUserId: string | null | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SendConsentPayload) => sendConsentForm(payload),
    onSuccess: () => {
      if (parentUserId) {
        queryClient.invalidateQueries({
          queryKey: clinicKeys.consents(parentUserId),
        });
      }
    },
  });
}
