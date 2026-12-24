'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { OnboardNurseryResult } from '@upllyft-b2b/types';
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
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useOnboardNursery } from '@/hooks/use-admin';
import { EMIRATE_LABEL, LICENSE_AUTHORITY_LABEL } from '@/lib/labels';
import { EMIRATE_VALUES } from '@/lib/validation/facility';
import {
  EDUCATION_AUTHORITIES,
  onboardNurserySchema,
  type OnboardNurseryValues,
} from '@/lib/validation/admin';

const EMPTY: OnboardNurseryValues = {
  name: '',
  type: 'NURSERY',
  adminEmail: '',
  licenseAuthority: 'KHDA',
  emirate: 'DUBAI',
  licenseNo: '',
};

/**
 * The combined action: organisation + first site + named admin in one go. The
 * admin must already have an Upllyft account (the API refuses to invent one).
 */
export function OnboardNurseryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { toast } = useToast();
  const onboard = useOnboardNursery();
  const [result, setResult] = useState<OnboardNurseryResult | null>(null);
  const form = useForm<OnboardNurseryValues>({
    resolver: zodResolver(onboardNurserySchema),
    defaultValues: EMPTY,
  });
  const { register, handleSubmit, formState, reset } = form;

  useEffect(() => {
    if (open) reset(EMPTY);
  }, [open, reset]);

  // Clear the success panel when the dialog closes so the next open starts fresh.
  const handleOpenChange = (next: boolean) => {
    if (!next) setResult(null);
    onOpenChange(next);
  };

  const onSubmit = handleSubmit((values) =>
    onboard.mutate(
      { ...values, licenseNo: values.licenseNo || undefined },
      {
        onSuccess: setResult,
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Could not onboard the nursery'),
            description: 'The admin needs an Upllyft account first.',
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Onboard a nursery or school</DialogTitle>
          <DialogDescription>
            Creates the organisation, its first site and names the admin in one
            step. The organisation starts in “Setting up”.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-teal-50 p-4 text-sm text-teal-900">
              <CheckCircle2
                className="w-5 h-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p>
                Done. The organisation{' '}
                <strong>{result.organizationSlug}</strong> and its first site
                are ready; the admin can sign in and finish setup.
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
              >
                Close
              </Button>
              <Link
                href={`/org/${result.organizationSlug}`}
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 px-4 py-2 text-sm font-medium text-white shadow-md hover:from-teal-600 hover:to-teal-700"
              >
                Open organisation
              </Link>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
              <Field
                id="n-name"
                label="Name"
                required
                error={formState.errors.name?.message}
              >
                <Input
                  id="n-name"
                  placeholder="Little Acorns Nursery"
                  {...register('name')}
                />
              </Field>
              <Field
                id="n-type"
                label="Type"
                required
                error={formState.errors.type?.message}
              >
                <NativeSelect id="n-type" {...register('type')}>
                  <option value="NURSERY">Nursery</option>
                  <option value="SCHOOL">School</option>
                </NativeSelect>
              </Field>
            </div>
            <Field
              id="n-admin"
              label="Admin email"
              required
              hint="Must already have an Upllyft account."
              error={formState.errors.adminEmail?.message}
            >
              <Input id="n-admin" type="email" {...register('adminEmail')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="n-authority"
                label="Licensed by"
                required
                error={formState.errors.licenseAuthority?.message}
              >
                <NativeSelect
                  id="n-authority"
                  {...register('licenseAuthority')}
                >
                  {EDUCATION_AUTHORITIES.map((a) => (
                    <option key={a} value={a}>
                      {LICENSE_AUTHORITY_LABEL[a]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field
                id="n-emirate"
                label="Emirate"
                required
                error={formState.errors.emirate?.message}
              >
                <NativeSelect id="n-emirate" {...register('emirate')}>
                  {EMIRATE_VALUES.map((e) => (
                    <option key={e} value={e}>
                      {EMIRATE_LABEL[e]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <Field
              id="n-licence"
              label="Licence number"
              error={formState.errors.licenseNo?.message}
            >
              <Input id="n-licence" {...register('licenseNo')} />
            </Field>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                disabled={onboard.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={onboard.isPending}>
                {onboard.isPending ? 'Onboarding…' : 'Onboard'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
