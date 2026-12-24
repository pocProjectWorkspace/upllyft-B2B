'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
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
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useCreateOrganization } from '@/hooks/use-admin';
import { ORG_KIND_LABEL } from '@/lib/labels';
import {
  ORG_KIND_VALUES,
  createOrganizationSchema,
  type CreateOrganizationValues,
} from '@/lib/validation/admin';

const EMPTY: CreateOrganizationValues = {
  name: '',
  kind: 'CLINIC_GROUP',
  adminEmail: '',
  adminName: '',
  description: '',
};

/** Platform admin creates the org at INVITED and the founding admin gets an email. */
export function CreateOrganizationDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { toast } = useToast();
  const create = useCreateOrganization();
  const form = useForm<CreateOrganizationValues>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: EMPTY,
  });
  const { register, handleSubmit, formState, reset } = form;

  useEffect(() => {
    if (open) reset(EMPTY);
  }, [open, reset]);

  const onSubmit = handleSubmit((values) =>
    create.mutate(
      {
        name: values.name,
        kind: values.kind,
        adminEmail: values.adminEmail,
        adminName: values.adminName || undefined,
        description: values.description || undefined,
      },
      {
        onSuccess: (org) => {
          toast({
            title: 'Organisation created',
            description: `${values.adminEmail} has been invited to set up ${org.name}.`,
            variant: 'success',
          });
          onOpenChange(false);
        },
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Could not create the organisation'),
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create organisation</DialogTitle>
          <DialogDescription>
            We email the admin an invitation. They set the organisation up, then
            it comes back here for you to activate.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field
            id="o-name"
            label="Organisation name"
            required
            error={formState.errors.name?.message}
          >
            <Input
              id="o-name"
              placeholder="Sunrise Therapy Centre"
              {...register('name')}
            />
          </Field>
          <Field
            id="o-kind"
            label="Type"
            required
            error={formState.errors.kind?.message}
          >
            <NativeSelect id="o-kind" {...register('kind')}>
              {ORG_KIND_VALUES.map((k) => (
                <option key={k} value={k}>
                  {ORG_KIND_LABEL[k]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="o-admin-email"
              label="Admin email"
              required
              error={formState.errors.adminEmail?.message}
            >
              <Input
                id="o-admin-email"
                type="email"
                {...register('adminEmail')}
              />
            </Field>
            <Field
              id="o-admin-name"
              label="Admin name"
              error={formState.errors.adminName?.message}
            >
              <Input id="o-admin-name" {...register('adminName')} />
            </Field>
          </div>
          <Field
            id="o-description"
            label="Notes"
            error={formState.errors.description?.message}
          >
            <Textarea
              id="o-description"
              rows={2}
              {...register('description')}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={create.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create and invite admin'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
