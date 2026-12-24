'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import { Button, Input, useToast } from '@upllyft-b2b/ui';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useInviteOrgMember } from '@/hooks/use-org-setup';
import {
  inviteMemberSchema,
  type InviteMemberValues,
} from '@/lib/validation/organization';

/**
 * Invite a colleague to the organisation by email. `showRole` exposes the
 * ADMIN/MEMBER choice (the setup wizard keeps everyone a MEMBER).
 */
export function InviteMemberForm({
  slug,
  showRole = false,
  onInvited,
}: {
  slug: string;
  showRole?: boolean;
  onInvited?: () => void;
}) {
  const { toast } = useToast();
  const invite = useInviteOrgMember(slug);
  const form = useForm<InviteMemberValues>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: '', name: '', role: 'MEMBER' },
  });
  const { register, handleSubmit, formState, reset } = form;

  const onSubmit = handleSubmit((values) =>
    invite.mutate(
      {
        email: values.email,
        name: values.name || undefined,
        role: values.role,
      },
      {
        onSuccess: () => {
          toast({
            title: 'Invitation sent',
            description: values.email,
            variant: 'success',
          });
          reset();
          onInvited?.();
        },
        onError: (err) =>
          toast({
            title: 'Could not send the invitation',
            description: getApiErrorMessage(err),
            variant: 'destructive',
          }),
      },
    ),
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={`grid gap-3 sm:items-end ${showRole ? 'sm:grid-cols-[1fr_1fr_10rem_auto]' : 'sm:grid-cols-[1fr_1fr_auto]'}`}
    >
      <Field
        id="invite-email"
        label="Email"
        required
        error={formState.errors.email?.message}
      >
        <Input
          id="invite-email"
          type="email"
          placeholder="colleague@example.com"
          {...register('email')}
        />
      </Field>
      <Field
        id="invite-name"
        label="Name"
        error={formState.errors.name?.message}
      >
        <Input id="invite-name" {...register('name')} />
      </Field>
      {showRole && (
        <Field
          id="invite-role"
          label="Role"
          error={formState.errors.role?.message}
        >
          <NativeSelect id="invite-role" {...register('role')}>
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Administrator</option>
          </NativeSelect>
        </Field>
      )}
      <Button
        type="submit"
        variant="outline"
        disabled={invite.isPending}
        className="h-[42px]"
      >
        {invite.isPending ? 'Sending…' : 'Invite'}
      </Button>
    </form>
  );
}
