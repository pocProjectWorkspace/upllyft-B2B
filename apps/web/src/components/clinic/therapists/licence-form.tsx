'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import {
  CREDENTIAL_STATUSES,
  type CredentialStatus,
  type TherapistDetail,
} from '@upllyft-b2b/types';
import { Button, Input, useToast } from '@upllyft-b2b/ui';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useUpdateTherapistCredentials } from '@/hooks/use-clinic-therapists';
import {
  licenceSchema,
  type LicenceValues,
} from '@/lib/validation/clinic-therapists';

/**
 * Licence number, expiry and verification status (`PATCH /admin/therapists/:id/credentials`).
 * The platform exposes this endpoint but its detail page has no control for it; this
 * is the gate that makes a therapist assignable, so clinic admins get it here.
 */
export function LicenceForm({
  facilityId,
  therapist,
  onSaved,
}: {
  facilityId: string;
  therapist: TherapistDetail;
  onSaved?: () => void;
}) {
  const { toast } = useToast();
  const save = useUpdateTherapistCredentials(facilityId, therapist.id);
  const { register, handleSubmit, formState } = useForm<LicenceValues>({
    resolver: zodResolver(licenceSchema),
    defaultValues: {
      licenceNumber: therapist.licenceNumber ?? '',
      licenceExpiry: therapist.licenceExpiry
        ? therapist.licenceExpiry.slice(0, 10)
        : '',
      credentialStatus: therapist.credentialStatus,
    },
  });
  const e = formState.errors;

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        licenceNumber: values.licenceNumber || undefined,
        licenceExpiry: values.licenceExpiry
          ? new Date(values.licenceExpiry).toISOString()
          : undefined,
        credentialStatus: values.credentialStatus as CredentialStatus,
      },
      {
        onSuccess: () => {
          toast({ title: 'Licence updated', variant: 'success' });
          onSaved?.();
        },
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Couldn’t update the licence'),
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
    >
      <Field
        id="lic-number"
        label="Licence Number"
        error={e.licenceNumber?.message}
      >
        <Input
          id="lic-number"
          placeholder="e.g. DHA-P-0123456"
          {...register('licenceNumber')}
        />
      </Field>
      <Field
        id="lic-expiry"
        label="Licence Expiry"
        error={e.licenceExpiry?.message}
      >
        <Input id="lic-expiry" type="date" {...register('licenceExpiry')} />
      </Field>
      <Field
        id="lic-status"
        label="Credential Status"
        error={e.credentialStatus?.message}
      >
        <NativeSelect id="lic-status" {...register('credentialStatus')}>
          {CREDENTIAL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <div className="md:col-span-3 flex justify-end">
        <Button
          type="submit"
          disabled={save.isPending || !formState.isDirty}
          className="bg-teal-600 hover:bg-teal-700 bg-none"
        >
          {save.isPending ? (
            <>
              <Loader2
                className="w-4 h-4 animate-spin mr-2"
                aria-hidden="true"
              />
              Saving…
            </>
          ) : (
            'Save licence'
          )}
        </Button>
      </div>
    </form>
  );
}
