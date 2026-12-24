'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import {
  FACILITY_ROLES,
  type FacilityRole,
  type FacilityType,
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
  useToast,
} from '@upllyft-b2b/ui';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useStaffMutations } from '@/hooks/use-facilities';
import { FACILITY_ROLE_HINT, FACILITY_ROLE_LABEL } from '@/lib/labels';
import { addStaffSchema, type AddStaffValues } from '@/lib/validation/facility';

/** Roles that make sense per site type (the API accepts any; this keeps the picker honest). */
export function rolesForFacilityType(type: FacilityType): FacilityRole[] {
  if (type === 'CLINIC') {
    return FACILITY_ROLES.filter(
      (r) => r !== 'INCLUSION_LEAD' && r !== 'KEYWORKER',
    );
  }
  return FACILITY_ROLES.filter(
    (r) => r !== 'CLINICAL_LEAD' && r !== 'THERAPIST' && r !== 'BILLING',
  );
}

export function AddStaffDialog({
  facilityId,
  facilityType,
  open,
  onOpenChange,
}: {
  facilityId: string;
  facilityType: FacilityType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const { add } = useStaffMutations(facilityId);
  const roles = rolesForFacilityType(facilityType);
  const form = useForm<AddStaffValues>({
    resolver: zodResolver(addStaffSchema),
    defaultValues: {
      email: '',
      role: roles.includes('KEYWORKER') ? 'KEYWORKER' : 'THERAPIST',
    },
  });
  const { register, handleSubmit, formState, reset, watch } = form;
  const role = watch('role') as FacilityRole;

  useEffect(() => {
    if (open)
      reset({
        email: '',
        role: roles.includes('KEYWORKER') ? 'KEYWORKER' : 'THERAPIST',
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = handleSubmit((values) =>
    add.mutate(
      { email: values.email, role: values.role as FacilityRole },
      {
        onSuccess: () => {
          toast({
            title: 'Staff member added',
            description: values.email,
            variant: 'success',
          });
          onOpenChange(false);
        },
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Could not add this person'),
            description:
              'They need an Upllyft account first. Ask them to sign up, then try again.',
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add staff to this site</DialogTitle>
          <DialogDescription>
            Staff are invited, never created for them: enter the email of an
            existing Upllyft account.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field
            id="staff-email"
            label="Email"
            required
            error={formState.errors.email?.message}
          >
            <Input
              id="staff-email"
              type="email"
              placeholder="colleague@example.com"
              {...register('email')}
            />
          </Field>
          <Field
            id="staff-role"
            label="Role"
            required
            error={formState.errors.role?.message}
            hint={FACILITY_ROLE_HINT[role]}
          >
            <NativeSelect id="staff-role" {...register('role')}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {FACILITY_ROLE_LABEL[r]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={add.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={add.isPending}>
              {add.isPending ? 'Adding…' : 'Add staff member'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
