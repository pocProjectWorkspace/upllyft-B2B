'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import {
  EMIRATES,
  FACILITY_CAPABILITIES,
  type CreateFacilityPayload,
  type FacilityDetail,
  type LicenseAuthority,
} from '@upllyft-b2b/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
  useToast,
} from '@upllyft-b2b/ui';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useCreateFacility, useUpdateFacility } from '@/hooks/use-facilities';
import { EMIRATE_LABEL, LICENSE_AUTHORITY_LABEL } from '@/lib/labels';
import {
  compact,
  createFacilitySchema,
  editFacilitySchema,
  type FacilityFormValues,
} from '@/lib/validation/facility';

type Props =
  | {
      mode: 'create';
      organizationId: string;
      /** Org admins and platform staff may add a clinic (platform PR #93). */
      allowClinic?: boolean;
      open: boolean;
      onOpenChange: (open: boolean) => void;
      onCreated?: (facilityId: string) => void;
    }
  | {
      mode: 'edit';
      facility: FacilityDetail;
      open: boolean;
      onOpenChange: (open: boolean) => void;
    };

const EMPTY: FacilityFormValues = {
  type: 'NURSERY',
  name: '',
  licenseNo: '',
  licenseAuthority: '',
  emirate: '',
  address: '',
  phone: '',
  email: '',
};

/**
 * Create or edit a site. Creation is NURSERY | SCHOOL only: the API onboards clinics
 * through its legacy clinic path, so the CLINIC option explains that instead of failing.
 */
export function FacilityFormDialog(props: Props) {
  const { toast } = useToast();
  const isEdit = props.mode === 'edit';
  const create = useCreateFacility();
  const update = useUpdateFacility(isEdit ? props.facility.id : '');
  const busy = create.isPending || update.isPending;

  const defaults: FacilityFormValues = isEdit
    ? {
        type: props.facility.type,
        name: props.facility.name,
        licenseNo: props.facility.licenseNo ?? '',
        licenseAuthority: props.facility.licenseAuthority ?? '',
        emirate: props.facility.emirate ?? '',
        address: props.facility.address ?? '',
        phone: props.facility.phone ?? '',
        email: props.facility.email ?? '',
      }
    : EMPTY;

  const form = useForm<FacilityFormValues>({
    resolver: zodResolver(isEdit ? editFacilitySchema : createFacilitySchema),
    defaultValues: defaults,
  });
  const { register, handleSubmit, formState, watch, reset, setValue } = form;

  useEffect(() => {
    if (props.open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.open]);

  const type = watch('type');
  const validAuthorities = useMemo(
    () => FACILITY_CAPABILITIES[type]?.validAuthorities ?? [],
    [type],
  );
  const currentAuthority = watch('licenseAuthority');
  useEffect(() => {
    if (
      currentAuthority &&
      !validAuthorities.includes(currentAuthority as LicenseAuthority)
    ) {
      setValue('licenseAuthority', '');
    }
  }, [type, currentAuthority, validAuthorities, setValue]);

  const onSubmit = handleSubmit((values) => {
    const onError = (err: unknown) =>
      toast({
        title: getApiErrorMessage(err, 'Could not save the site'),
        variant: 'destructive',
      });

    const { type: siteType, ...rest } = values;
    const payload = compact(rest) as Partial<
      Omit<CreateFacilityPayload, 'type' | 'organizationId'>
    >;

    if (isEdit) {
      update.mutate(payload, {
        onSuccess: () => {
          toast({ title: 'Site updated', variant: 'success' });
          props.onOpenChange(false);
        },
        onError,
      });
      return;
    }

    create.mutate(
      {
        ...payload,
        name: values.name,
        type: siteType,
        organizationId: props.organizationId,
      },
      {
        onSuccess: (created) => {
          toast({
            title: 'Site added',
            description: created.name,
            variant: 'success',
          });
          props.onOpenChange(false);
          props.onCreated?.(created.id);
        },
        onError,
      },
    );
  });

  const e = formState.errors as Record<
    string,
    { message?: string } | undefined
  >;

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit site' : 'Add a site'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update the details for this site.'
              : 'A site is a clinic, nursery or school your organisation runs. Staff, rooms and children attach to it.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="facility-type"
              label="Type"
              required
              error={e.type?.message}
            >
              <NativeSelect
                id="facility-type"
                disabled={isEdit}
                {...register('type')}
              >
                <option value="NURSERY">Nursery</option>
                <option value="SCHOOL">School</option>
                <option value="CLINIC">Clinic</option>
              </NativeSelect>
            </Field>
            <Field
              id="facility-name"
              label="Name"
              required
              error={e.name?.message}
              className="sm:col-span-1"
            >
              <Input
                id="facility-name"
                placeholder="Little Acorns Nursery"
                {...register('name')}
              />
            </Field>
          </div>

          {!isEdit && type === 'CLINIC' && (
            <p
              className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
              role="status"
            >
              {props.allowClinic
                ? 'A clinic starts in draft compliance until the Upllyft team verifies its licence. Cases, clinical notes and billing open up once it is active.'
                : 'Clinics are added by an organisation administrator or the Upllyft team so their regulatory details can be verified.'}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="facility-authority"
              label="Licensing authority"
              error={e.licenseAuthority?.message}
            >
              <NativeSelect
                id="facility-authority"
                error={e.licenseAuthority?.message}
                {...register('licenseAuthority')}
              >
                <option value="">Not set</option>
                {validAuthorities.map((a) => (
                  <option key={a} value={a}>
                    {LICENSE_AUTHORITY_LABEL[a]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field
              id="facility-license"
              label="Licence number"
              error={e.licenseNo?.message}
            >
              <Input id="facility-license" {...register('licenseNo')} />
            </Field>
          </div>

          <Field
            id="facility-emirate"
            label="Emirate"
            error={e.emirate?.message}
          >
            <NativeSelect id="facility-emirate" {...register('emirate')}>
              <option value="">Not set</option>
              {EMIRATES.map((em) => (
                <option key={em} value={em}>
                  {EMIRATE_LABEL[em]}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <Field
            id="facility-address"
            label="Address"
            error={e.address?.message}
          >
            <Textarea id="facility-address" rows={2} {...register('address')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="facility-phone" label="Phone" error={e.phone?.message}>
              <Input id="facility-phone" type="tel" {...register('phone')} />
            </Field>
            <Field id="facility-email" label="Email" error={e.email?.message}>
              <Input id="facility-email" type="email" {...register('email')} />
            </Field>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => props.onOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                busy || (!isEdit && type === 'CLINIC' && !props.allowClinic)
              }
            >
              {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Add site'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
