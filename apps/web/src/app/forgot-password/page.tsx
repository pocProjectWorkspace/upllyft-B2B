'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { forgotPassword, getApiErrorMessage } from '@upllyft-b2b/api-client';
import { Button, Input } from '@upllyft-b2b/ui';
import { ArrowLeft, Mail, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthCard, AuthOutcome, FormError } from '@/components/auth/auth-shell';
import { getCaptcha } from '@/lib/api/auth';
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from '@/lib/validation/auth';

const captchaKey = ['auth', 'captcha'] as const;

export default function ForgotPasswordPage() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  // A captcha can only be tried once, so it is refetched after every failed submit.
  const captcha = useQuery({
    queryKey: captchaKey,
    queryFn: getCaptcha,
    staleTime: 0,
    retry: 0,
  });

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '', captcha: '' },
  });
  const { register, handleSubmit, formState, resetField } = form;

  const refreshCaptcha = () => {
    resetField('captcha');
    queryClient.invalidateQueries({ queryKey: captchaKey });
  };

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await forgotPassword({
        email: values.email,
        captcha: values.captcha,
        captchaToken: captcha.data?.captchaToken,
      });
      setSentTo(values.email);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Something went wrong. Please try again.'),
      );
      refreshCaptcha();
    }
  });

  if (sentTo) {
    return (
      <AuthOutcome
        tone="success"
        icon={<Mail className="w-8 h-8" aria-hidden="true" />}
        title="Check your email"
        description={
          <>
            We&apos;ve sent a password reset link to{' '}
            <strong className="text-gray-700">{sentTo}</strong>.
          </>
        }
        action={
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm text-teal-600 hover:text-teal-700 font-medium"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to sign in
          </Link>
        }
      />
    );
  }

  return (
    <AuthCard
      title="Forgot password"
      description="Enter your email and we'll send you a reset link."
      footer={
        <>
          Remember your password?{' '}
          <Link
            href="/login"
            className="text-teal-600 hover:text-teal-700 font-medium"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormError message={error} />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@organisation.com"
          error={formState.errors.email?.message}
          {...register('email')}
        />

        <div>
          <label
            className="block text-sm font-medium text-gray-700 mb-1"
            htmlFor="captcha"
          >
            Enter the characters you see
          </label>
          <div className="flex items-center gap-3 mb-2">
            {captcha.isPending ? (
              <div
                className="flex-1 h-14 bg-gray-100 rounded-xl animate-pulse"
                aria-busy="true"
              />
            ) : captcha.data?.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- data: URI from the API
              <img
                src={captcha.data.image}
                alt="Captcha challenge"
                className="flex-1 h-14 border border-gray-200 rounded-xl bg-white object-contain"
              />
            ) : (
              <div className="flex-1 h-14 bg-red-50 border border-red-200 rounded-xl flex items-center justify-center">
                <span className="text-xs text-red-500">
                  Captcha failed to load
                </span>
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={refreshCaptcha}
              disabled={captcha.isFetching}
              aria-label="Refresh captcha"
            >
              <RefreshCw
                className={`w-4 h-4 ${captcha.isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </Button>
          </div>
          <Input
            id="captcha"
            type="text"
            autoComplete="off"
            placeholder="Enter captcha"
            error={formState.errors.captcha?.message}
            {...register('captcha')}
          />
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={formState.isSubmitting || !captcha.data}
        >
          {formState.isSubmitting ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
    </AuthCard>
  );
}
