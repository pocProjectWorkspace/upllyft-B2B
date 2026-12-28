'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
} from '@upllyft-b2b/ui';
import { CheckCircle2, Loader2, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { useCreateTherapist } from '@/hooks/use-clinic-therapists';
import {
  ADD_THERAPIST_DEFAULTS,
  addTherapistSchema,
  type AddTherapistValues,
} from '@/lib/validation/clinic-therapists';

/**
 * "+ Add Therapist", ported from the platform's `add-therapist-modal.tsx`.
 * A new account is emailed a link to set a password; an existing therapist
 * account with no clinic is attached instead (`invited: false`).
 */
export function AddTherapistModal({
  facilityId,
  open,
  onOpenChange,
}: {
  facilityId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center">
              <UserPlus className="w-4 h-4 text-teal-600" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle>Add New Therapist</DialogTitle>
              <DialogDescription>
                They join this clinic’s staff as a therapist.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {/* Mounted only while open, so the form resets on every opening. */}
        <AddTherapistForm
          facilityId={facilityId}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function AddTherapistForm({
  facilityId,
  onClose,
}: {
  facilityId: string;
  onClose: () => void;
}) {
  const create = useCreateTherapist(facilityId);
  const [error, setError] = useState<string | null>(null);
  const [invited, setInvited] = useState<boolean | null>(null);
  const [specialtyInput, setSpecialtyInput] = useState('');
  const { register, handleSubmit, formState, watch, setValue } =
    useForm<AddTherapistValues>({
      resolver: zodResolver(addTherapistSchema),
      defaultValues: ADD_THERAPIST_DEFAULTS,
    });
  const specializations = watch('specializations');
  const name = watch('name');
  const email = watch('email');
  const e = formState.errors;

  const addSpecialty = () => {
    const v = specialtyInput.trim();
    if (v && !specializations.includes(v)) {
      setValue('specializations', [...specializations, v], {
        shouldDirty: true,
      });
    }
    setSpecialtyInput('');
  };
  const removeSpecialty = (s: string) =>
    setValue(
      'specializations',
      specializations.filter((x) => x !== s),
      { shouldDirty: true },
    );

  const onSubmit = handleSubmit((values) => {
    setError(null);
    create.mutate(
      {
        name: values.name,
        email: values.email,
        title: values.title || undefined,
        phone: values.phone || undefined,
        specializations: values.specializations.length
          ? values.specializations
          : undefined,
      },
      {
        onSuccess: (created) => {
          setInvited(created.invited !== false);
          setTimeout(onClose, 1500);
        },
        onError: (err) =>
          setError(getApiErrorMessage(err, 'Failed to create therapist')),
      },
    );
  });

  if (invited !== null) {
    return (
      <div
        className="py-12 flex flex-col items-center justify-center text-center"
        role="status"
      >
        <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-green-500" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Therapist Created!
        </h3>
        <p className="text-sm text-gray-500 max-w-sm">
          {invited
            ? 'The therapist has been added and emailed a link to set their password.'
            : 'They already had an Upllyft account, so they have been added to your clinic and can sign in as usual.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && (
        <div
          role="alert"
          className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field id="t-name" label="Full Name" required error={e.name?.message}>
          <Input
            id="t-name"
            placeholder="Dr. Sarah Smith"
            {...register('name')}
          />
        </Field>
        <Field
          id="t-email"
          label="Email Address"
          required
          error={e.email?.message}
        >
          <Input
            id="t-email"
            type="email"
            placeholder="sarah@clinic.com"
            {...register('email')}
          />
        </Field>
        <Field id="t-title" label="Job Title" error={e.title?.message}>
          <Input
            id="t-title"
            placeholder="e.g. Speech Therapist"
            {...register('title')}
          />
        </Field>
        <Field id="t-phone" label="Phone Number" error={e.phone?.message}>
          <Input
            id="t-phone"
            type="tel"
            placeholder="+971 50 123 4567"
            {...register('phone')}
          />
        </Field>
      </div>

      <div className="space-y-3">
        <label
          htmlFor="t-specialty"
          className="text-sm font-medium text-gray-700"
        >
          Specializations
        </label>
        <div className="flex gap-2">
          <Input
            id="t-specialty"
            value={specialtyInput}
            onChange={(ev) => setSpecialtyInput(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') {
                ev.preventDefault();
                addSpecialty();
              }
            }}
            placeholder="Add specialty and press enter..."
            className="flex-1"
          />
          <button
            type="button"
            onClick={addSpecialty}
            disabled={!specialtyInput.trim()}
            className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-200 disabled:opacity-50 transition-colors"
          >
            Add
          </button>
        </div>
        {specializations.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {specializations.map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 text-teal-700 text-xs font-medium rounded-lg"
              >
                {s}
                <button
                  type="button"
                  onClick={() => removeSpecialty(s)}
                  className="hover:text-teal-900"
                  aria-label={`Remove ${s}`}
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}
        {e.specializations?.message && (
          <p className="text-xs text-red-500">{e.specializations.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={create.isPending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={create.isPending || !name || !email}
          className="bg-teal-600 hover:bg-teal-700 bg-none"
        >
          {create.isPending ? (
            <>
              <Loader2
                className="w-4 h-4 animate-spin mr-2"
                aria-hidden="true"
              />
              Creating...
            </>
          ) : (
            'Create Therapist'
          )}
        </Button>
      </div>
    </form>
  );
}
