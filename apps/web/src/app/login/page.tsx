'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage, useAuth } from '@upllyft-b2b/api-client';
import { Input } from '@upllyft-b2b/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthSplit, FormError } from '@/components/auth/auth-shell';
import { PasswordInput } from '@/components/auth/password-input';
import { getSafeNext } from '@/lib/safe-next';
import { loginSchema, type LoginValues } from '@/lib/validation/auth';

function GoogleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export default function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { register, handleSubmit, formState } = form;

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(getSafeNext());
    }
  }, [isLoading, isAuthenticated, router]);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await login(values.email, values.password);
      // Back to wherever they were headed. Same-origin paths only; see getSafeNext.
      router.push(getSafeNext());
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password'));
    }
  });

  function handleGoogleLogin() {
    window.location.href = '/api/auth/google';
  }

  return (
    <AuthSplit>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome back</h1>
      <p className="text-gray-500 text-sm leading-relaxed mb-8">
        Sign in to manage your organisation&apos;s facilities, staff and
        children.
      </p>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormError message={error} />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@organisation.com"
          error={formState.errors.email?.message}
          {...register('email')}
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={formState.errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm text-teal-600 hover:text-teal-700 font-medium"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={formState.isSubmitting}
          className="w-full bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-xl px-4 py-3 text-sm font-semibold hover:from-teal-600 hover:to-teal-700 shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {formState.isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="flex items-center gap-4 my-6">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-gray-400 font-medium">
          Or continue with
        </span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        className="w-full flex items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 transition-colors"
      >
        <GoogleIcon />
        Continue with Google
      </button>

      <p className="text-center text-sm text-gray-500 mt-8">
        New here? Organisation accounts are created by invitation. Ask your
        organisation&apos;s administrator, or the Upllyft team, to invite you.
      </p>
    </AuthSplit>
  );
}
