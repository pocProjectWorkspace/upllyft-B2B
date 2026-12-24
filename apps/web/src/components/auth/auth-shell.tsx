import type { ReactNode } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import Image from '@/components/app-image';

const HERO_POINTS = [
  'One account across all your clinics, nurseries and schools',
  'Staff roles that match how your sites actually run',
  'Children linked to your sites with consent, never a copy of their record',
  'Screenings and observations that stay within what each site may see',
];

/**
 * Split sign-in layout: form on the left, teal hero on the right (hidden on
 * phones). Same recipe as the platform's login page with organisation copy.
 */
export function AuthSplit({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 xl:px-24 bg-white">
        <div className="w-full max-w-md mx-auto">
          <div className="flex items-center gap-2.5 mb-10">
            <Image
              src="/logo.png"
              alt="Upllyft"
              className="h-10 w-auto"
              width={73}
              height={40}
              priority
            />
            <span className="text-sm font-semibold text-gray-500">
              for Organisations
            </span>
          </div>
          {children}
          <AuthFooter />
        </div>
      </div>

      <div className="hidden md:flex bg-gradient-to-br from-teal-600 via-teal-700 to-teal-800 flex-col justify-center px-12 lg:px-16 xl:px-20 relative overflow-hidden">
        <div className="absolute top-[-8%] right-[-8%] w-[400px] h-[400px] rounded-full bg-white/5" />
        <div className="absolute bottom-[-12%] left-[-6%] w-[350px] h-[350px] rounded-full bg-white/5" />
        <div className="relative z-10 max-w-lg">
          <h2 className="text-4xl font-bold text-white leading-tight">
            Run every setting from one place
          </h2>
          <p className="text-teal-100 text-base mt-4 leading-relaxed">
            Facilities, staff, rosters and consent for the organisations
            supporting neurodivergent children.
          </p>
          <ul className="mt-10 space-y-4">
            {HERO_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <CheckCircle2
                  className="w-5 h-5 text-teal-300 flex-shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="text-white text-sm">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Centred card layout for forgot/reset password, invitation landing and similar. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Image
              src="/logo.png"
              alt="Upllyft"
              className="h-12 w-auto"
              width={88}
              height={48}
              priority
            />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          {description && <p className="text-gray-500 mt-1">{description}</p>}
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          {children}
        </div>
        {footer && (
          <div className="text-center text-sm text-gray-500 mt-4">{footer}</div>
        )}
      </div>
    </div>
  );
}

/** Icon tile + heading + copy for success/invalid outcomes inside auth screens. */
export function AuthOutcome({
  tone,
  icon,
  title,
  description,
  action,
}: {
  tone: 'success' | 'error';
  icon: ReactNode;
  title: string;
  description: ReactNode;
  action?: ReactNode;
}) {
  const tile =
    tone === 'success'
      ? 'bg-gradient-to-br from-teal-400 to-teal-600 text-white'
      : 'bg-red-100 text-red-600';
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 px-4">
      <div className="w-full max-w-md text-center">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 ${tile}`}
        >
          {icon}
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{title}</h1>
        <p className="text-gray-500 mb-6">{description}</p>
        {action}
      </div>
    </div>
  );
}

export function AuthFooter() {
  return (
    <div className="mt-8 pt-6 border-t border-gray-100 text-center text-xs text-gray-400 space-y-1">
      <p>
        <Link href="/privacy-policy" className="hover:text-gray-600 underline">
          Privacy Policy
        </Link>
        {' · '}
        <Link
          href="/terms-of-service"
          className="hover:text-gray-600 underline"
        >
          Terms of Service
        </Link>
      </p>
      <p>&copy; {new Date().getFullYear()} Upllyft</p>
    </div>
  );
}

/** Inline error banner used above auth forms. */
export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="bg-red-50 text-red-600 text-sm rounded-xl px-4 py-3 border border-red-100"
    >
      {message}
    </div>
  );
}
