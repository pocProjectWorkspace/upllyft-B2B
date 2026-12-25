'use client';

import { getApiErrorMessage, getApiErrorStatus } from '@upllyft-b2b/api-client';
import type { ConsentForm } from '@upllyft-b2b/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  useToast,
} from '@upllyft-b2b/ui';
import { FileText } from 'lucide-react';
import { useState } from 'react';
import { LinesSkeleton } from '@/components/skeletons';
import {
  usePatientConsents,
  useSendConsentForm,
} from '@/hooks/use-clinic-patients';
import { formatDate } from '@/lib/format';

const STATUS_CONFIG: Record<
  ConsentForm['status'],
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Pending',
    className: 'bg-gray-50 text-gray-600 border-gray-200',
  },
  SENT: {
    label: 'Awaiting signature',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  SIGNED: {
    label: 'Signed',
    className: 'bg-green-50 text-green-700 border-green-200',
  },
  DECLINED: {
    label: 'Declined',
    className: 'bg-red-50 text-red-600 border-red-200',
  },
  EXPIRED: {
    label: 'Expired',
    className: 'bg-gray-50 text-gray-500 border-gray-200',
  },
};

/**
 * DocuSign consent form panel, ported from the platform's `consent-panel.tsx`.
 * `parentUserId` is the guardian's User id (the API's `ConsentForm.patientId`);
 * walk-ins whose guardian has not claimed the child have none yet.
 * This is separate from the facility `ChildConsent` that unlocks the record.
 */
export function ConsentPanel({
  parentUserId,
  childId,
  childName,
  parentName,
  parentEmail,
  canSend,
}: {
  parentUserId: string | null;
  childId: string;
  childName: string;
  parentName: string;
  parentEmail: string | null;
  canSend: boolean;
}) {
  const { toast } = useToast();
  const consents = usePatientConsents(parentUserId);
  const send = useSendConsentForm(parentUserId);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const list = consents.data ?? [];
  const latest = list[0];
  const showSend =
    !latest || latest.status === 'DECLINED' || latest.status === 'EXPIRED';
  const showResend = latest?.status === 'SENT';
  const forbidden =
    consents.isError && getApiErrorStatus(consents.error) === 403;

  const doSend = () => {
    if (!parentUserId || !parentEmail) return;
    setError(null);
    send.mutate(
      {
        patientId: parentUserId,
        intakeId: childId,
        patientName: childName,
        parentName,
        parentEmail,
      },
      {
        onSuccess: () => {
          setConfirming(false);
          toast({
            title: 'Consent form sent',
            description: parentEmail,
            variant: 'success',
          });
        },
        onError: (err) =>
          setError(
            getApiErrorMessage(
              err,
              'Failed to send consent form. Please check your DocuSign configuration.',
            ),
          ),
      },
    );
  };

  const canAct = canSend && !!parentUserId && !!parentEmail;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-gray-400" aria-hidden="true" />
          <h3 className="text-base font-semibold text-gray-900">
            Consent Form
          </h3>
        </div>
        {canAct && (showSend || showResend) && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700"
          >
            {showResend ? 'Resend' : 'Send Consent Form'}
          </button>
        )}
      </div>

      {!parentUserId ? (
        <p className="text-sm text-gray-500">
          The guardian has not claimed this child on Upllyft yet, so a consent
          form cannot be sent. Resend the claim link from the roster if needed.
        </p>
      ) : consents.isPending ? (
        <LinesSkeleton rows={2} />
      ) : forbidden ? (
        <p className="text-sm text-gray-500">
          Consent forms are managed by clinic admins and therapists on the
          platform; your role cannot view them here.
        </p>
      ) : consents.isError ? (
        <p className="text-sm text-red-600" role="alert">
          Couldn’t load consent forms. {getApiErrorMessage(consents.error)}
        </p>
      ) : list.length === 0 ? (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center">
            <FileText className="w-5 h-5 text-gray-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-gray-500">No consent form sent</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((c) => {
            const cfg = STATUS_CONFIG[c.status];
            return (
              <li
                key={c.id}
                className="flex items-center justify-between p-3 rounded-xl border border-gray-100"
              >
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.className}`}
                >
                  {c.status === 'SIGNED' ? '✓ ' : ''}
                  {cfg.label}
                </span>
                <span className="text-xs text-gray-500">
                  {c.signedAt
                    ? `Signed ${formatDate(c.signedAt)}`
                    : c.sentAt
                      ? `Sent ${formatDate(c.sentAt)}`
                      : `Created ${formatDate(c.createdAt)}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {showResend ? 'Resend consent form?' : 'Send consent form?'}
            </DialogTitle>
            <DialogDescription>
              The parent will receive a signing link in their Upllyft account.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {[
              ['Child', childName],
              ['Parent', parentName],
              ['Email', parentEmail ?? '—'],
            ].map(([label, value]) => (
              <div key={label} className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs font-medium text-gray-500 uppercase">
                  {label}
                </p>
                <p className="text-sm text-gray-900">{value}</p>
              </div>
            ))}
          </div>
          {error && (
            <div
              role="alert"
              className="p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700"
            >
              {error}
            </div>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={send.isPending}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={doSend}
              disabled={send.isPending}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-teal-600 rounded-xl hover:bg-teal-700 disabled:opacity-50"
            >
              {send.isPending ? 'Sending…' : showResend ? 'Resend' : 'Send'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
