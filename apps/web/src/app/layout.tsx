import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { cookies } from 'next/headers';
import { fetchServerUser } from '@/lib/server-user';
import { Providers } from './providers';
import { ToastProvider } from './toast-provider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3010';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'Upllyft for Organisations',
    template: '%s · Upllyft for Organisations',
  },
  description:
    'Manage your clinics, nurseries and schools on Upllyft: facilities, staff, children and consent in one place.',
  applicationName: 'Upllyft for Organisations',
  icons: { icon: '/favicon.ico' },
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Server-rendered auth: read the access cookie and start /auth/me here. The
  // promise is streamed to AuthProvider, so the shell renders immediately and
  // the user arrives in the same response instead of a separate client round
  // trip. Reading cookies makes every route dynamic; this is an authenticated
  // app, so nothing was CDN-cached anyway.
  const token = (await cookies()).get('upllyft_access_token')?.value ?? null;
  const serverUser = token ? fetchServerUser(token) : null;

  // suppressHydrationWarning on <html>/<body> only: browser extensions stamp
  // attributes onto these two tags before React loads. Real mismatches deeper
  // in the tree are still reported.
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <Providers serverUser={serverUser}>
          {children}
          <ToastProvider />
        </Providers>
      </body>
    </html>
  );
}
