'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { Organization } from '@upllyft-b2b/types';
import { Button, Card, Input, Textarea, useToast } from '@upllyft-b2b/ui';
import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { LogoField } from '@/components/org/logo-field';
import { ORG_COLOR_DEFAULTS, contrastOn } from '@/components/org/org-theme';
import { PageHeader } from '@/components/page-header';
import { FormSkeleton } from '@/components/skeletons';
import { OrgStatusBadge } from '@/components/status-badge';
import {
  useOrgAccess,
  useOrganization,
  useUpdateOrgSettings,
} from '@/hooks/use-organizations';
import { ORG_KIND_LABEL } from '@/lib/labels';
import {
  orgSettingsSchema,
  type OrgSettingsValues,
} from '@/lib/validation/organization';

export default function OrgSettingsPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { canManage, isResolved } = useOrgAccess(slug);
  const org = useOrganization(slug);

  // Settings are admin-only; members who land here go back to the overview.
  useEffect(() => {
    if (isResolved && !canManage) router.replace(`/org/${slug}`);
  }, [isResolved, canManage, router, slug]);

  if (org.isPending || !isResolved) return <FormSkeleton bare />;
  if (org.isError) {
    return (
      <div className="py-10 flex justify-center">
        <ErrorState
          error={org.error}
          onRetry={() => org.refetch()}
          homeHref={`/org/${slug}`}
          homeLabel="Back to overview"
        />
      </div>
    );
  }
  if (!canManage) return <FormSkeleton bare />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Your organisation’s details and branding. Colours tint the workspace for everyone in it."
        actions={<OrgStatusBadge status={org.data.status ?? 'ACTIVE'} />}
      />
      <SettingsForm
        key={org.data.updatedAt ?? org.data.id}
        slug={slug}
        org={org.data}
      />
    </div>
  );
}

function SettingsForm({ slug, org }: { slug: string; org: Organization }) {
  const { toast } = useToast();
  const update = useUpdateOrgSettings(slug);
  const form = useForm<OrgSettingsValues>({
    resolver: zodResolver(orgSettingsSchema),
    defaultValues: {
      name: org.name,
      description: org.description ?? '',
      website: org.website ?? '',
      primaryColor: org.primaryColor || ORG_COLOR_DEFAULTS.primary,
      secondaryColor: org.secondaryColor || ORG_COLOR_DEFAULTS.secondary,
      accentColor: org.accentColor || ORG_COLOR_DEFAULTS.accent,
    },
  });
  const { register, handleSubmit, formState, watch, reset } = form;
  const primary = watch('primaryColor');
  const secondary = watch('secondaryColor');
  const accent = watch('accentColor');

  const onSubmit = handleSubmit((values) =>
    update.mutate(
      {
        name: values.name,
        description: values.description || undefined,
        website: values.website || undefined,
        primaryColor: values.primaryColor,
        secondaryColor: values.secondaryColor,
        accentColor: values.accentColor,
      },
      {
        onSuccess: (saved) => {
          toast({ title: 'Settings saved', variant: 'success' });
          reset({
            name: saved.name,
            description: saved.description ?? '',
            website: saved.website ?? '',
            primaryColor: saved.primaryColor || ORG_COLOR_DEFAULTS.primary,
            secondaryColor:
              saved.secondaryColor || ORG_COLOR_DEFAULTS.secondary,
            accentColor: saved.accentColor || ORG_COLOR_DEFAULTS.accent,
          });
        },
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Could not save'),
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card className="p-6 space-y-5">
        <div>
          <h2 className="font-semibold text-gray-900">General</h2>
          <p className="text-sm text-gray-500">
            {org.kind ? ORG_KIND_LABEL[org.kind] : 'Organisation'} ·{' '}
            <span className="font-mono text-xs">{org.slug}</span>
          </p>
        </div>
        <LogoField slug={slug} logo={org.logo ?? null} />
        <Field
          id="name"
          label="Organisation name"
          required
          error={formState.errors.name?.message}
        >
          <Input id="name" {...register('name')} />
        </Field>
        <Field
          id="description"
          label="About"
          error={formState.errors.description?.message}
        >
          <Textarea id="description" rows={4} {...register('description')} />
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
      </Card>

      <Card className="p-6 space-y-5">
        <div>
          <h2 className="font-semibold text-gray-900">Branding</h2>
          <p className="text-sm text-gray-500">
            Used for the sidebar, highlights and the overview banner.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <ColorField
            id="primaryColor"
            label="Primary"
            value={primary}
            error={formState.errors.primaryColor?.message}
            register={register('primaryColor')}
          />
          <ColorField
            id="secondaryColor"
            label="Secondary"
            value={secondary}
            error={formState.errors.secondaryColor?.message}
            register={register('secondaryColor')}
          />
          <ColorField
            id="accentColor"
            label="Accent"
            value={accent}
            error={formState.errors.accentColor?.message}
            register={register('accentColor')}
          />
        </div>
        <div
          className="rounded-2xl p-5"
          style={{
            background: `linear-gradient(to right, ${safeHex(primary)}, ${safeHex(secondary)})`,
            color: contrastOn(safeHex(primary)),
          }}
          aria-label="Preview"
        >
          <p className="text-lg font-bold">{watch('name') || org.name}</p>
          <p className="text-sm opacity-90">
            This is how your workspace banner will look.
          </p>
          <span
            className="mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              background: safeHex(accent),
              color: contrastOn(safeHex(accent)),
            }}
          >
            Accent
          </span>
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="ghost"
          onClick={() => reset()}
          disabled={!formState.isDirty || update.isPending}
        >
          Discard changes
        </Button>
        <Button type="submit" disabled={!formState.isDirty || update.isPending}>
          {update.isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}

function ColorField({
  id,
  label,
  value,
  error,
  register,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  register: ReturnType<
    ReturnType<typeof useForm<OrgSettingsValues>>['register']
  >;
}) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="flex items-center gap-2">
        <span
          className="h-10 w-10 shrink-0 rounded-xl border border-gray-200"
          style={{ background: safeHex(value) }}
          aria-hidden="true"
        />
        <Input
          id={id}
          placeholder="#14b8a6"
          className="font-mono"
          {...register}
        />
      </div>
    </Field>
  );
}

function safeHex(value: string): string {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)
    ? value
    : ORG_COLOR_DEFAULTS.primary;
}
