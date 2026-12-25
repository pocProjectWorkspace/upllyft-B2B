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
  Textarea,
  useToast,
} from '@upllyft-b2b/ui';
import {
  AlertCircle,
  ClipboardList,
  Loader2,
  Phone,
  User,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useCreateWalkinPatient } from '@/hooks/use-clinic-patients';
import {
  GENDER_OPTIONS,
  REFERRAL_OPTIONS,
  RELATIONSHIP_OPTIONS,
  WALKIN_DEFAULTS,
  walkinPatientSchema,
  type WalkinPatientValues,
} from '@/lib/validation/clinic';

/**
 * Walk-in registration, ported from the platform's `new-patient-modal.tsx`.
 * Creates the child in the intake queue and emails the guardian a claim link
 * when an email is given; no case is created until a therapist is assigned.
 */
export function NewPatientModal({
  facilityId,
  open,
  onOpenChange,
  onCreated,
}: {
  facilityId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (patientId: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center">
              <UserRound className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle>Register Walk-in Patient</DialogTitle>
              <DialogDescription>
                Patient will be added to the intake queue
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {/* Mounted only while open, so the form resets on every opening. */}
        <WalkinForm
          facilityId={facilityId}
          onClose={() => onOpenChange(false)}
          onCreated={onCreated}
        />
      </DialogContent>
    </Dialog>
  );
}

function WalkinForm({
  facilityId,
  onClose,
  onCreated,
}: {
  facilityId: string;
  onClose: () => void;
  onCreated?: (patientId: string) => void;
}) {
  const { toast } = useToast();
  const create = useCreateWalkinPatient(facilityId);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<WalkinPatientValues>({
    resolver: zodResolver(walkinPatientSchema),
    defaultValues: WALKIN_DEFAULTS,
  });
  const { register, handleSubmit, formState } = form;
  const today = new Date().toISOString().slice(0, 10);

  const onSubmit = handleSubmit((values) => {
    setError(null);
    create.mutate(
      {
        ...values,
        guardianEmail: values.guardianEmail || undefined,
        primaryConcern: values.primaryConcern || undefined,
      },
      {
        onSuccess: (patient) => {
          toast({
            title: 'Patient registered',
            description: patient.claimSent
              ? 'Added to the intake queue; the guardian has been emailed a link to confirm.'
              : 'Added to the intake queue.',
            variant: 'success',
          });
          onClose();
          onCreated?.(patient.id);
        },
        onError: (err) =>
          setError(getApiErrorMessage(err, 'Could not register the patient')),
      },
    );
  });
  const e = formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <section>
        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <User className="w-4 h-4 text-teal-600" aria-hidden="true" />
          Child Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            id="firstName"
            label="First Name"
            required
            error={e.firstName?.message}
          >
            <Input
              id="firstName"
              placeholder="e.g. Ahmed"
              {...register('firstName')}
            />
          </Field>
          <Field
            id="lastName"
            label="Last Name"
            required
            error={e.lastName?.message}
          >
            <Input
              id="lastName"
              placeholder="e.g. Al-Rashid"
              {...register('lastName')}
            />
          </Field>
          <Field
            id="dateOfBirth"
            label="Date of Birth"
            required
            error={e.dateOfBirth?.message}
          >
            <Input
              id="dateOfBirth"
              type="date"
              max={today}
              {...register('dateOfBirth')}
            />
          </Field>
          <Field id="gender" label="Gender" required error={e.gender?.message}>
            <NativeSelect id="gender" {...register('gender')}>
              {GENDER_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      </section>

      <div className="border-t border-gray-100" />

      <section>
        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-teal-600" aria-hidden="true" />
          Visit Details
        </h3>
        <div className="space-y-4">
          <Field
            id="referralSource"
            label="Referral Source"
            error={e.referralSource?.message}
          >
            <NativeSelect id="referralSource" {...register('referralSource')}>
              {REFERRAL_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field
            id="primaryConcern"
            label="Primary Concern / Reason for Visit"
            error={e.primaryConcern?.message}
          >
            <Textarea
              id="primaryConcern"
              rows={3}
              className="resize-none"
              placeholder="e.g. Delayed speech, sensory processing difficulties, autism assessment..."
              {...register('primaryConcern')}
            />
          </Field>
        </div>
      </section>

      <div className="border-t border-gray-100" />

      <section>
        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <Phone className="w-4 h-4 text-teal-600" aria-hidden="true" />
          Guardian / Parent Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            id="guardianName"
            label="Guardian Name"
            required
            error={e.guardianName?.message}
          >
            <Input
              id="guardianName"
              placeholder="e.g. Mohammed Al-Rashid"
              {...register('guardianName')}
            />
          </Field>
          <Field
            id="guardianRelationship"
            label="Relationship"
            error={e.guardianRelationship?.message}
          >
            <NativeSelect
              id="guardianRelationship"
              {...register('guardianRelationship')}
            >
              {RELATIONSHIP_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field
            id="guardianPhone"
            label="Phone"
            required
            error={e.guardianPhone?.message}
          >
            <Input
              id="guardianPhone"
              type="tel"
              placeholder="+971 50 XXX XXXX"
              {...register('guardianPhone')}
            />
          </Field>
          <Field
            id="guardianEmail"
            label="Email"
            hint="Optional. Sends the guardian a link to claim the child’s record."
            error={e.guardianEmail?.message}
          >
            <Input
              id="guardianEmail"
              type="email"
              placeholder="parent@example.com"
              {...register('guardianEmail')}
            />
          </Field>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700"
        >
          <AlertCircle
            className="w-4 h-4 mt-0.5 flex-shrink-0"
            aria-hidden="true"
          />
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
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
          disabled={create.isPending}
          className="bg-teal-600 hover:bg-teal-700 bg-none px-6"
        >
          {create.isPending ? (
            <>
              <Loader2
                className="w-4 h-4 animate-spin mr-2"
                aria-hidden="true"
              />
              Registering...
            </>
          ) : (
            'Register Patient'
          )}
        </Button>
      </div>
    </form>
  );
}
