'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type {
  AddRosterChildPayload,
  FacilityMember,
  Room,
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
import { useRosterMutations } from '@/hooks/use-facilities';
import {
  compact,
  rosterChildSchema,
  type RosterChildValues,
} from '@/lib/validation/facility';

const EMPTY: RosterChildValues = {
  firstName: '',
  dateOfBirth: '',
  gender: 'female',
  roomId: '',
  keyworkerId: '',
  guardianName: '',
  guardianEmail: '',
  guardianPhone: '',
  guardianRelationship: '',
};

/**
 * Add a child to a site's roster and invite their guardian to claim the record.
 * No consent is captured here: adding a child is a statement about attendance, the
 * guardian grants permission themselves through the claim link.
 */
export function AddChildDialog({
  facilityId,
  rooms,
  staff,
  open,
  onOpenChange,
}: {
  facilityId: string;
  rooms: Room[];
  staff: FacilityMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const { add } = useRosterMutations(facilityId);
  const form = useForm<RosterChildValues>({
    resolver: zodResolver(rosterChildSchema),
    defaultValues: EMPTY,
  });
  const { register, handleSubmit, formState, reset } = form;

  useEffect(() => {
    if (open) reset(EMPTY);
  }, [open, reset]);

  const keyworkers = staff.filter((s) => s.status === 'ACTIVE');

  const onSubmit = handleSubmit((values) =>
    add.mutate(compact(values) as AddRosterChildPayload, {
      onSuccess: () => {
        toast({
          title: 'Child added to the roster',
          description: `We’ve emailed ${values.guardianEmail} a link to confirm.`,
          variant: 'success',
        });
        onOpenChange(false);
      },
      onError: (err) =>
        toast({
          title: getApiErrorMessage(err, 'Could not add the child'),
          variant: 'destructive',
        }),
    }),
  );
  const e = formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a child</DialogTitle>
          <DialogDescription>
            The guardian receives an email to confirm the child and decide what
            this site may see. Until then the record stays locked.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold text-gray-900">
              Child
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="child-name"
                label="Name"
                required
                error={e.firstName?.message}
              >
                <Input id="child-name" {...register('firstName')} />
              </Field>
              <Field
                id="child-dob"
                label="Date of birth"
                required
                error={e.dateOfBirth?.message}
              >
                <Input
                  id="child-dob"
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  {...register('dateOfBirth')}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                id="child-gender"
                label="Gender"
                required
                error={e.gender?.message}
              >
                <NativeSelect id="child-gender" {...register('gender')}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </NativeSelect>
              </Field>
              <Field id="child-room" label="Room" error={e.roomId?.message}>
                <NativeSelect id="child-room" {...register('roomId')}>
                  <option value="">Not placed</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field
                id="child-keyworker"
                label="Keyworker"
                error={e.keyworkerId?.message}
              >
                <NativeSelect id="child-keyworker" {...register('keyworkerId')}>
                  <option value="">None</option>
                  {keyworkers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.user.name ?? s.user.email}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold text-gray-900">
              Guardian
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="guardian-name"
                label="Name"
                required
                error={e.guardianName?.message}
              >
                <Input id="guardian-name" {...register('guardianName')} />
              </Field>
              <Field
                id="guardian-relationship"
                label="Relationship"
                error={e.guardianRelationship?.message}
              >
                <Input
                  id="guardian-relationship"
                  placeholder="Mother, father, carer…"
                  {...register('guardianRelationship')}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="guardian-email"
                label="Email"
                required
                error={e.guardianEmail?.message}
              >
                <Input
                  id="guardian-email"
                  type="email"
                  {...register('guardianEmail')}
                />
              </Field>
              <Field
                id="guardian-phone"
                label="Phone"
                error={e.guardianPhone?.message}
              >
                <Input
                  id="guardian-phone"
                  type="tel"
                  {...register('guardianPhone')}
                />
              </Field>
            </div>
          </fieldset>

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
              {add.isPending ? 'Adding…' : 'Add child and email guardian'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
