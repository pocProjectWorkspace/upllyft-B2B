'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { AdminOrganization, OrgReviewAction } from '@upllyft-b2b/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Textarea,
  useToast,
} from '@upllyft-b2b/ui';
import { useState } from 'react';
import { Field } from '@/components/field';
import { ORG_STATUS, OrgStatusBadge } from '@/components/status-badge';
import { useReviewOrganization } from '@/hooks/use-admin';
import { ORG_KIND_LABEL } from '@/lib/labels';
import { formatDate } from '@/lib/format';

export const REVIEW_COPY: Record<
  OrgReviewAction,
  {
    title: string;
    button: string;
    noteLabel?: string;
    noteRequired?: boolean;
    destructive?: boolean;
  }
> = {
  ACTIVATE: { title: 'Activate organisation', button: 'Activate' },
  SEND_BACK: {
    title: 'Send setup back',
    button: 'Send back',
    noteLabel: 'What needs to change (sent to the org admin)',
    noteRequired: true,
  },
  SUSPEND: {
    title: 'Suspend organisation',
    button: 'Suspend',
    noteLabel: 'Reason (sent to the org admin)',
    destructive: true,
  },
  REACTIVATE: { title: 'Reactivate organisation', button: 'Reactivate' },
};

export function ReviewOrganizationDialog({
  target,
  onClose,
}: {
  target: { org: AdminOrganization; action: OrgReviewAction } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      {target && (
        // Keyed so the note resets whenever a different org/action opens.
        <ReviewBody
          key={`${target.org.id}:${target.action}`}
          org={target.org}
          action={target.action}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

function ReviewBody({
  org,
  action,
  onClose,
}: {
  org: AdminOrganization;
  action: OrgReviewAction;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const review = useReviewOrganization();
  const [note, setNote] = useState('');
  const copy = REVIEW_COPY[action];
  const noteMissing = !!copy.noteRequired && !note.trim();

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>
          <span className="font-medium text-gray-900">{org.name}</span> ·
          currently{' '}
          {ORG_STATUS[org.status ?? 'ACTIVE']?.label.toLowerCase() ?? 'unknown'}
        </DialogDescription>
      </DialogHeader>

      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 rounded-xl bg-gray-50 p-4">
        <Row label="Type" value={org.kind ? ORG_KIND_LABEL[org.kind] : '—'} />
        <Row label="Status" value={<OrgStatusBadge status={org.status} />} />
        <Row
          label="Admin"
          value={
            org.admin
              ? `${org.admin.name ?? ''} ${org.admin.email}`.trim()
              : (org.pendingAdminInvite?.email ?? 'No admin')
          }
        />
        <Row label="Submitted" value={formatDate(org.setupSubmittedAt)} />
        {org.description && <Row label="About" value={org.description} wide />}
        {org.reviewNote && (
          <Row label="Last note" value={org.reviewNote} wide />
        )}
      </dl>

      {copy.noteLabel && (
        <Field
          id="review-note"
          label={copy.noteLabel}
          required={copy.noteRequired}
        >
          <Textarea
            id="review-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          disabled={review.isPending}
        >
          Cancel
        </Button>
        <Button
          type="button"
          disabled={review.isPending || noteMissing}
          className={
            copy.destructive ? 'bg-red-600 hover:bg-red-700 bg-none' : undefined
          }
          onClick={() =>
            review.mutate(
              { id: org.id, action, note: note.trim() || undefined },
              {
                onSuccess: (updated) => {
                  toast({
                    title: `${org.name}: ${ORG_STATUS[updated.status ?? 'ACTIVE']?.label ?? 'updated'}`,
                    variant: 'success',
                  });
                  onClose();
                },
                onError: (err) =>
                  toast({
                    title: getApiErrorMessage(
                      err,
                      'Could not update the organisation',
                    ),
                    variant: 'destructive',
                  }),
              },
            )
          }
        >
          {review.isPending ? 'Working…' : copy.button}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function Row({
  label,
  value,
  wide,
}: {
  label: string;
  value: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-gray-900 whitespace-pre-wrap">{value}</dd>
    </div>
  );
}
