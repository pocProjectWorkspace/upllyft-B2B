'use client';

import { getApiErrorMessage, useRequireAuth } from '@upllyft-b2b/api-client';
import { Button, Card, useToast } from '@upllyft-b2b/ui';
import { Inbox } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { SignOutButton } from '@/components/sign-out-button';
import { ListSkeleton, RowsSkeleton } from '@/components/skeletons';
import {
  useAcceptInvitation,
  useDeclineInvitation,
  useMyInvitations,
} from '@/hooks/use-invitations';

export default function InvitationsPage() {
  const { isReady } = useRequireAuth();
  const router = useRouter();
  const { toast } = useToast();
  const invitations = useMyInvitations(isReady);
  const accept = useAcceptInvitation();
  const decline = useDeclineInvitation();
  const busyToken = accept.isPending
    ? accept.variables
    : decline.isPending
      ? decline.variables
      : null;

  if (!isReady) return <ListSkeleton rows={3} />;

  const handleAccept = (token: string) =>
    accept.mutate(token, {
      onSuccess: ({ nextPath }) => {
        toast({
          title: nextPath ? 'You’re the admin' : 'Invitation accepted',
          description: nextPath
            ? 'Let’s set up your organisation.'
            : 'You have joined the organisation.',
          variant: 'success',
        });
        router.push(nextPath ?? '/');
      },
      onError: (err) =>
        toast({
          title: 'Could not accept the invitation',
          description: getApiErrorMessage(err),
          variant: 'destructive',
        }),
    });

  const handleDecline = (token: string) =>
    decline.mutate(token, {
      onSuccess: () => toast({ title: 'Invitation declined' }),
      onError: (err) =>
        toast({
          title: 'Could not decline the invitation',
          description: getApiErrorMessage(err),
          variant: 'destructive',
        }),
    });

  return (
    <div className="min-h-screen bg-gray-50/50">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <PageHeader
          title="Invitations"
          description="Organisations that have invited you to join them."
          actions={<SignOutButton variant="compact" />}
        />

        {invitations.isPending ? (
          <RowsSkeleton rows={2} />
        ) : invitations.isError ? (
          <ErrorState
            variant="inline"
            description="We couldn’t load your invitations."
            error={invitations.error}
            onRetry={() => invitations.refetch()}
            className="bg-white rounded-2xl border border-gray-100"
          />
        ) : invitations.data.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No pending invitations"
            description="When an organisation invites you, it will appear here."
            action={
              <Link
                href="/"
                className="inline-flex items-center px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:border-teal-300 transition-colors"
              >
                Go to my organisation
              </Link>
            }
          />
        ) : (
          <ul className="space-y-4">
            {invitations.data.map((invitation) => {
              const busy = busyToken === invitation.token;
              return (
                <li key={invitation.id}>
                  <Card className="p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                      <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center font-bold text-xl shrink-0">
                        {invitation.organization?.name?.charAt(0) || 'O'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-lg font-medium text-gray-900 truncate">
                          {invitation.organization?.name || 'An organisation'}
                        </h2>
                        <p className="text-gray-500 mt-1 text-sm">
                          <span className="font-medium text-gray-700">
                            {invitation.invitedBy?.name ||
                              invitation.invitedBy?.email ||
                              'Someone'}
                          </span>{' '}
                          invited you to join as{' '}
                          <span className="font-medium lowercase">
                            {invitation.role}
                          </span>
                          .
                        </p>
                        <p className="text-gray-400 text-xs mt-2">
                          Received{' '}
                          {new Date(invitation.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Button
                          variant="outline"
                          onClick={() => handleDecline(invitation.token)}
                          disabled={busy}
                        >
                          Decline
                        </Button>
                        <Button
                          onClick={() => handleAccept(invitation.token)}
                          disabled={busy}
                        >
                          {busy && accept.isPending ? 'Accepting…' : 'Accept'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
