'use client';

import { useQuery } from '@tanstack/react-query';
import { APP_URLS, getApiErrorMessage, useAuth } from '@upllyft-b2b/api-client';
import { Skeleton } from '@upllyft-b2b/ui';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { AuthCard } from '@/components/auth/auth-shell';
import { AuthCardSkeleton } from '@/components/skeletons';
import { invitationKeys, verifyInvitation } from '@/lib/api/organizations';

/**
 * Where an organisation invitation email lands (`/accept-invitation?token=…`).
 * Signed-in users go straight to their invitations; others sign in with the invited
 * email, then come back to accept. Accounts are created on the Upllyft hub.
 */
function AcceptInvitation() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const token = params.get('token') ?? '';

  const verified = useQuery({
    queryKey: invitationKeys.verify(token),
    queryFn: () => verifyInvitation(token),
    enabled: !!token,
    retry: 0,
  });

  useEffect(() => {
    if (!isLoading && user && verified.data) router.replace('/invitations');
  }, [isLoading, user, verified.data, router]);

  const next = encodeURIComponent('/invitations');
  const email = verified.data?.invitation.email ?? '';
  const errorMessage = !token
    ? 'This invitation link is incomplete.'
    : verified.isError
      ? getApiErrorMessage(
          verified.error,
          'This invitation is no longer valid.',
        )
      : null;

  if (errorMessage) {
    return (
      <AuthCard title="Invitation not available" description={errorMessage}>
        <Link
          href="/login"
          className="block text-center text-sm font-semibold text-teal-700 hover:underline"
        >
          Go to sign in
        </Link>
      </AuthCard>
    );
  }

  if (verified.isPending || !verified.data) {
    return (
      <AuthCard title="Checking your invitation…">
        <Skeleton className="mx-auto h-24 w-full rounded-xl" />
      </AuthCard>
    );
  }

  const { invitation, userExists } = verified.data;
  const registerHref = APP_URLS.main
    ? `${APP_URLS.main}/register?email=${encodeURIComponent(email)}&next=${encodeURIComponent(
        `${APP_URLS.organisations}/invitations`,
      )}`
    : null;

  return (
    <AuthCard
      title={`Join ${invitation.organization?.name ?? 'the organisation'} on Upllyft`}
      description={
        <>
          {invitation.invitedBy?.name
            ? `${invitation.invitedBy.name} invited `
            : 'You were invited as '}
          <strong className="text-gray-700">{email}</strong>.{' '}
          {userExists
            ? 'Sign in with this email to accept.'
            : 'Create your Upllyft account with this email, then come back to accept.'}
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Link
          href={`/login?next=${next}`}
          className="inline-flex justify-center rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:from-teal-600 hover:to-teal-700 hover:shadow-lg transition-all"
        >
          {userExists ? 'Sign in to accept' : 'I already have an account'}
        </Link>
        {!userExists && registerHref && (
          <a
            href={registerHref}
            className="inline-flex justify-center rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:border-teal-300 transition-colors"
          >
            Create an account on Upllyft
          </a>
        )}
      </div>
    </AuthCard>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <AcceptInvitation />
    </Suspense>
  );
}
