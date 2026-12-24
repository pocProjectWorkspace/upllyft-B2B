'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage, resetPassword } from '@upllyft-b2b/api-client';
import { Button } from '@upllyft-b2b/ui';
import { AlertTriangle, Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthCard, AuthOutcome, FormError } from '@/components/auth/auth-shell';
import { PasswordInput } from '@/components/auth/password-input';
import { AuthCardSkeleton } from '@/components/skeletons';
import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from '@/lib/validation/auth';

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get('token');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const { register, handleSubmit, formState } = form;

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => router.push('/login'), 2500);
    return () => clearTimeout(t);
  }, [done, router]);

  if (!token) {
    return (
      <AuthOutcome
        tone="error"
        icon={<AlertTriangle className="w-8 h-8" aria-hidden="true" />}
        title="Invalid reset link"
        description="This password reset link is invalid or missing a token. Please request a new one."
        action={
          <Link
            href="/forgot-password"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-xl px-6 py-2.5 text-sm font-medium hover:from-teal-600 hover:to-teal-700 shadow-md hover:shadow-lg transition-all"
          >
            Request a new link
          </Link>
        }
      />
    );
  }

  if (done) {
    return (
      <AuthOutcome
        tone="success"
        icon={<Check className="w-8 h-8" aria-hidden="true" />}
        title="Password reset"
        description="Your password has been reset. Redirecting you to sign in…"
        action={
          <Link
            href="/login"
            className="text-sm text-teal-600 hover:text-teal-700 font-medium"
          >
            Go to sign in now
          </Link>
        }
      />
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await resetPassword({ token, password: values.password });
      setDone(true);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'This link may have expired. Request a new one.',
        ),
      );
    }
  });

  return (
    <AuthCard
      title="Choose a new password"
      description="Use at least 8 characters."
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormError message={error} />
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          error={formState.errors.password?.message}
          {...register('password')}
        />
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          error={formState.errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button
          type="submit"
          className="w-full"
          disabled={formState.isSubmitting}
        >
          {formState.isSubmitting ? 'Resetting…' : 'Reset password'}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
