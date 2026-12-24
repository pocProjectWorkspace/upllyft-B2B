'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { OrgSetup } from '@upllyft-b2b/types';
import {
  Badge,
  Button,
  Card,
  Input,
  Textarea,
  useToast,
} from '@upllyft-b2b/ui';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { InviteMemberForm } from '@/components/org/invite-member-form';
import { LogoField } from '@/components/org/logo-field';
import { SignOutButton } from '@/components/sign-out-button';
import { FormSkeleton } from '@/components/skeletons';
import { Stepper } from '@/components/stepper';
import {
  useOrgSetup,
  useSubmitOrgSetup,
  useUpdateOrgSetup,
} from '@/hooks/use-org-setup';
import { pluralize } from '@/lib/format';
import {
  COUNTRIES,
  setupContactSchema,
  setupProfileSchema,
  type SetupContactValues,
  type SetupProfileValues,
} from '@/lib/validation/organization';

const STEPS = [
  'Profile',
  'Contact & location',
  'Team',
  'Review & submit',
] as const;

/**
 * The org admin's first stop: profile, contact details and team, then submit for review.
 * OrgProtect sends every member of a not-yet-active org here; the page also covers the
 * "in review" and "suspended" states so there is always something sensible to show.
 */
export default function OrgSetupPage() {
  const { slug } = useParams<{ slug: string }>();
  const [step, setStep] = useState(0);
  const setup = useOrgSetup(slug);

  if (setup.isPending) {
    return (
      <Shell>
        <FormSkeleton bare />
      </Shell>
    );
  }

  if (setup.isError) {
    return (
      <Shell>
        <ErrorState
          title="We couldn’t load this organisation’s setup"
          error={setup.error}
          onRetry={() => setup.refetch()}
          homeHref="/"
        />
      </Shell>
    );
  }

  const data = setup.data;

  if (data.status !== 'SETTING_UP') {
    return (
      <Shell name={data.name}>
        <StatusPanel setup={data} />
      </Shell>
    );
  }

  const completed = [
    !!data.profile.description,
    !!(
      data.contact.region &&
      data.contact.city &&
      (data.contact.contactEmail || data.contact.contactPhone)
    ),
    data.team.memberCount > 1 || data.team.pendingInvites > 0,
  ]
    .map((done, i) => (done ? i : -1))
    .filter((i) => i >= 0);

  return (
    <Shell name={data.name}>
      {data.reviewNote && (
        <div
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          <p className="font-semibold">
            The Upllyft team asked for some changes
          </p>
          <p className="mt-1 whitespace-pre-wrap">{data.reviewNote}</p>
        </div>
      )}

      <Stepper
        steps={STEPS}
        current={step}
        onSelect={setStep}
        completed={completed}
        label="Setup steps"
      />

      {step === 0 && (
        <ProfileStep slug={slug} setup={data} onNext={() => setStep(1)} />
      )}
      {step === 1 && (
        <ContactStep
          slug={slug}
          setup={data}
          onBack={() => setStep(0)}
          onNext={() => setStep(2)}
        />
      )}
      {step === 2 && (
        <TeamStep
          slug={slug}
          setup={data}
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
        />
      )}
      {step === 3 && (
        <ReviewStep slug={slug} setup={data} onBack={() => setStep(2)} />
      )}
    </Shell>
  );
}

/* ------------------------------------------------------------------ */

function Shell({ name, children }: { name?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">
            Set up your organisation
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            {name ?? 'Organisation setup'}
          </h1>
        </div>
        <SignOutButton variant="compact" />
      </div>
      {children}
    </div>
  );
}

function StepIntro({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mt-1 text-sm text-gray-500">{text}</p>
    </div>
  );
}

function StepActions({
  onBack,
  nextLabel = 'Continue',
  busy,
  nextType = 'submit',
  onNext,
}: {
  onBack?: () => void;
  nextLabel?: string;
  busy?: boolean;
  nextType?: 'submit' | 'button';
  onNext?: () => void;
}) {
  return (
    <div className="flex justify-between pt-2">
      {onBack ? (
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
      ) : (
        <span />
      )}
      <Button type={nextType} onClick={onNext} disabled={busy}>
        {busy ? 'Saving…' : nextLabel}
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ProfileStep({
  slug,
  setup,
  onNext,
}: {
  slug: string;
  setup: OrgSetup;
  onNext: () => void;
}) {
  const { toast } = useToast();
  const save = useUpdateOrgSetup(slug);
  const form = useForm<SetupProfileValues>({
    resolver: zodResolver(setupProfileSchema),
    defaultValues: {
      description: setup.profile.description ?? '',
      website: setup.profile.website ?? '',
    },
  });
  const { register, handleSubmit, formState } = form;

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { description: values.description, website: values.website || null },
      {
        onSuccess: onNext,
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Could not save'),
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <Card className="p-6">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <StepIntro
          title="Tell families who you are"
          text="This appears on your organisation’s page."
        />
        <LogoField slug={slug} logo={setup.profile.logo} />
        <Field
          id="description"
          label="About your organisation"
          required
          error={formState.errors.description?.message}
        >
          <Textarea
            id="description"
            rows={4}
            placeholder="What you do, who you support, your approach…"
            {...register('description')}
          />
        </Field>
        <Field
          id="website"
          label="Website"
          error={formState.errors.website?.message}
        >
          <Input
            id="website"
            placeholder="https://"
            inputMode="url"
            {...register('website')}
          />
        </Field>
        <StepActions busy={save.isPending} />
      </form>
    </Card>
  );
}

function ContactStep({
  slug,
  setup,
  onBack,
  onNext,
}: {
  slug: string;
  setup: OrgSetup;
  onBack: () => void;
  onNext: () => void;
}) {
  const { toast } = useToast();
  const save = useUpdateOrgSetup(slug);
  const form = useForm<SetupContactValues>({
    resolver: zodResolver(setupContactSchema),
    defaultValues: {
      region: setup.contact.region ?? '',
      city: setup.contact.city ?? '',
      address: setup.contact.address ?? '',
      contactEmail: setup.contact.contactEmail ?? '',
      contactPhone: setup.contact.contactPhone ?? '',
      registrationNumber: setup.contact.registrationNumber ?? '',
    },
  });
  const { register, handleSubmit, formState, watch } = form;
  const region = watch('region');
  const regionIsCustom =
    !!region && !(COUNTRIES as readonly string[]).includes(region);

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      {
        region: values.region,
        city: values.city,
        address: values.address || null,
        contactEmail: values.contactEmail || null,
        contactPhone: values.contactPhone || null,
        registrationNumber: values.registrationNumber || null,
      },
      {
        onSuccess: onNext,
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Could not save'),
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <Card className="p-6">
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <StepIntro
          title="Where you are and how to reach you"
          text="Used by the Upllyft team to review and contact you."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="region"
            label="Country"
            required
            error={formState.errors.region?.message}
          >
            <NativeSelect
              id="region"
              error={formState.errors.region?.message}
              {...register('region')}
            >
              <option value="">Choose…</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              {regionIsCustom && <option value={region}>{region}</option>}
            </NativeSelect>
          </Field>
          <Field
            id="city"
            label="City"
            required
            error={formState.errors.city?.message}
          >
            <Input id="city" {...register('city')} />
          </Field>
        </div>
        <Field
          id="address"
          label="Address"
          error={formState.errors.address?.message}
        >
          <Textarea id="address" rows={2} {...register('address')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="contactEmail"
            label="Contact email"
            error={formState.errors.contactEmail?.message}
            hint="An email or a phone number is required."
          >
            <Input
              id="contactEmail"
              type="email"
              {...register('contactEmail')}
            />
          </Field>
          <Field
            id="contactPhone"
            label="Contact phone"
            error={formState.errors.contactPhone?.message}
          >
            <Input id="contactPhone" type="tel" {...register('contactPhone')} />
          </Field>
        </div>
        <Field
          id="registrationNumber"
          label="Registration / licence number"
          error={formState.errors.registrationNumber?.message}
        >
          <Input id="registrationNumber" {...register('registrationNumber')} />
        </Field>
        <StepActions onBack={onBack} busy={save.isPending} />
      </form>
    </Card>
  );
}

function TeamStep({
  slug,
  setup,
  onBack,
  onNext,
}: {
  slug: string;
  setup: OrgSetup;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <Card className="space-y-5 p-6">
      <StepIntro
        title="Bring in your team"
        text="Optional now — you can add people any time. Invitations go out straight away; colleagues get access once your organisation is activated."
      />
      <p className="text-sm text-gray-600">
        {pluralize(setup.team.memberCount, 'member')} ·{' '}
        {pluralize(setup.team.pendingInvites, 'pending invitation')}
      </p>
      <InviteMemberForm slug={slug} />
      <StepActions onBack={onBack} nextType="button" onNext={onNext} />
    </Card>
  );
}

function ReviewStep({
  slug,
  setup,
  onBack,
}: {
  slug: string;
  setup: OrgSetup;
  onBack: () => void;
}) {
  const { toast } = useToast();
  const submit = useSubmitOrgSetup(slug);
  const blocked = setup.missing.length > 0;

  return (
    <Card className="space-y-5 p-6">
      <StepIntro
        title="Check and submit"
        text="The Upllyft team reviews every new organisation before its workspace opens."
      />
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Summary label="About" value={setup.profile.description} />
        <Summary label="Website" value={setup.profile.website} />
        <Summary
          label="Location"
          value={[setup.contact.city, setup.contact.region]
            .filter(Boolean)
            .join(', ')}
        />
        <Summary label="Address" value={setup.contact.address} />
        <Summary
          label="Contact"
          value={[setup.contact.contactEmail, setup.contact.contactPhone]
            .filter(Boolean)
            .join(' · ')}
        />
        <Summary
          label="Registration no."
          value={setup.contact.registrationNumber}
        />
        <Summary
          label="Team"
          value={`${pluralize(setup.team.memberCount, 'member')}, ${setup.team.pendingInvites} invited`}
        />
      </dl>
      {blocked && (
        <p
          className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          Still needed: {setup.missing.join(', ')}.
        </p>
      )}
      <div className="flex justify-between">
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button
          type="button"
          onClick={() =>
            submit.mutate(undefined, {
              onSuccess: () =>
                toast({
                  title: 'Submitted for review',
                  description:
                    'We’ll email you once your organisation is activated.',
                  variant: 'success',
                }),
              onError: (err) =>
                toast({
                  title: getApiErrorMessage(err, 'Could not submit'),
                  variant: 'destructive',
                }),
            })
          }
          disabled={submit.isPending || blocked}
        >
          {submit.isPending ? 'Submitting…' : 'Submit for review'}
        </Button>
      </div>
    </Card>
  );
}

function Summary({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-gray-900">
        {value || <span className="text-gray-400">—</span>}
      </dd>
    </div>
  );
}

function StatusPanel({ setup }: { setup: OrgSetup }) {
  if (setup.status === 'IN_REVIEW') {
    return (
      <Card className="space-y-3 p-6">
        <Badge color="blue">In review</Badge>
        <h2 className="text-lg font-semibold text-gray-900">
          Thanks — your setup is with the Upllyft team
        </h2>
        <p className="text-sm text-gray-600">
          We review every new organisation before its workspace opens. You’ll
          get an email as soon as it’s activated, or if we need anything else.
        </p>
      </Card>
    );
  }
  if (setup.status === 'SUSPENDED') {
    return (
      <Card className="space-y-3 p-6">
        <Badge color="red">Suspended</Badge>
        <h2 className="text-lg font-semibold text-gray-900">
          This organisation is suspended
        </h2>
        {setup.reviewNote && (
          <p className="whitespace-pre-wrap text-sm text-gray-600">
            {setup.reviewNote}
          </p>
        )}
        <p className="text-sm text-gray-600">
          Please contact the Upllyft team if you think this is a mistake.
        </p>
      </Card>
    );
  }
  if (setup.status === 'INVITED') {
    return (
      <Card className="space-y-3 p-6">
        <Badge color="yellow">Invited</Badge>
        <p className="text-sm text-gray-600">
          Waiting for the organisation’s admin to accept their invitation.
        </p>
      </Card>
    );
  }
  return (
    <Card className="space-y-3 p-6">
      <Badge color="green">Active</Badge>
      <h2 className="text-lg font-semibold text-gray-900">
        Your organisation is live
      </h2>
      <Link
        href={`/org/${setup.slug}`}
        className="text-sm font-medium text-teal-700 hover:text-teal-800"
      >
        Go to your workspace →
      </Link>
    </Card>
  );
}
