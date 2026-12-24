# B — Web application architecture (apps/web-main, packages/api-client, packages/types)

Source: `C:/Users/UdayaSampanthan/Projects/upllyft-parent` (read-only). All paths below are relative to that root unless absolute. Anything not directly read from a file is marked **(inferred)**.

Workspace members (`pnpm-workspace.yaml`: `apps/*`, `packages/*`): `apps/{api,landing,mobile,web-admin,web-booking,web-cases,web-community,web-main,web-resources,web-screening}`; `packages/{ui,api-client,types,config}`. The six `web-*` apps other than `web-main` are retired (`CLAUDE.md` "Hub merge").

---

## 1. apps/web-main build/config surface

### package.json (`apps/web-main/package.json`, quoted in full)

```json
{
  "name": "@upllyft/web-main",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "type-check": "tsc --noEmit",
    "clean": "rm -rf .next .turbo"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.90.20",
    "@upllyft/api-client": "workspace:*",
    "@upllyft/types": "workspace:*",
    "@upllyft/ui": "workspace:*",
    "framer-motion": "^12.34.2",
    "lucide-react": "^0.563.0",
    "@hookform/resolvers": "^3.10.0",
    "date-fns": "^4.1.0",
    "react-error-boundary": "^6.1.1",
    "react-hook-form": "^7.71.1",
    "react-markdown": "^10.1.0",
    "recharts": "^2.15.4",
    "zod": "^3.25.76",
    "next": "16.1.6",
    "react": "19.2.3",
    "react-dom": "19.2.3",
    "tailwindcss-animate": "^1.0.7"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.1.6",
    "tailwindcss": "^4",
    "typescript": "^5"
  }
}
```

Notes:
- `react-hook-form`, `@hookform/resolvers` and `zod` are declared but **not imported anywhere in `apps/web-main/src`** (`grep -rlE "react-hook-form|@hookform|from 'zod'" apps/web-main/src` returns nothing). They are needed because `packages/ui/src/components/form.tsx` imports `react-hook-form` and web-main transpiles `@upllyft/ui`. Only `apps/mobile/app/(auth)/{login,signup}.tsx` actually use `zodResolver`.
- `react-error-boundary` is used in exactly one page: `apps/web-main/src/app/booking/invoices/page.tsx`.
- Root `package.json`: `"packageManager": "pnpm@10.23.0"`, `turbo ^2.8.3`, scripts `build|dev|lint|type-check|clean` = `turbo <task>`.

### next.config.ts (`apps/web-main/next.config.ts`, quoted near-full)

```ts
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
const HUB_ORIGIN = process.env.NEXT_PUBLIC_APP_MAIN_URL || "https://app.safehaven-upllyft.com";
const LEGACY_HOSTS = [
  { host: "community.safehaven-upllyft.com", prefix: "/community" },
  { host: "screening.safehaven-upllyft.com", prefix: "/screening" },
  { host: "booking.safehaven-upllyft.com", prefix: "/booking" },
  { host: "resources.safehaven-upllyft.com", prefix: "/resources" },
  { host: "cases.safehaven-upllyft.com", prefix: "/cases" },
  { host: "admin.safehaven-upllyft.com", prefix: "/clinic" },
];
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'flagcdn.com' },
      ...(process.env.NODE_ENV !== 'production'
        ? [{ protocol: 'http' as const, hostname: 'localhost' }, { protocol: 'http' as const, hostname: '127.0.0.1' }]
        : []),
    ],
    formats: ['image/avif', 'image/webp'],
  },
  transpilePackages: ["@upllyft/ui", "@upllyft/api-client", "@upllyft/types"],
  experimental: {
    optimizePackageImports: ["lucide-react", "@upllyft/ui"],
    proxyTimeout: 120_000,            // screening report generation > 30 s
  },
  async headers() { return [{ source: "/(.*)", headers: securityHeaders }]; },
  async redirects() {
    return [
      { source: "/api/auth/google", destination: `${API_URL}/api/auth/google`, permanent: false }, // OAuth must hit backend directly
      ...LEGACY_HOSTS.map(({ host, prefix }) => ({
        source: "/:path*", has: [{ type: "host" as const, value: host }],
        destination: `${HUB_ORIGIN}${prefix}/:path*`, permanent: true,
      })),
    ];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};
```

Remote images are rendered via `apps/web-main/src/components/app-image.tsx` (hosts outside the allowlist fall back to `unoptimized`, see `src/lib/image-hosts.ts`).

### tsconfig.json (`apps/web-main/tsconfig.json`, full)

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true, "skipLibCheck": true, "strict": true, "noEmit": true,
    "esModuleInterop": true, "module": "esnext", "moduleResolution": "bundler",
    "resolveJsonModule": true, "isolatedModules": true, "jsx": "react-jsx", "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", ".next/dev/types/**/*.ts", "**/*.mts"],
  "exclude": ["node_modules"]
}
```
It does **not** extend `packages/config/tsconfig.nextjs.json` (that preset exists — `packages/config/{tsconfig.base,tsconfig.nextjs,tsconfig.nestjs}.json`, `eslint-preset.js`, `tailwind.config.js` — but web-main is a standalone create-next-app tsconfig).

### eslint (`apps/web-main/eslint.config.mjs`, full)

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
const eslintConfig = defineConfig([
  ...nextVitals, ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
export default eslintConfig;
```

### postcss (`apps/web-main/postcss.config.mjs`, full)
```js
const config = { plugins: { "@tailwindcss/postcss": {} } };
export default config;
```

### globals.css head (`apps/web-main/src/app/globals.css`)
```css
@import "tailwindcss";
@import "../../../../packages/ui/src/styles.css";
@plugin "tailwindcss-animate";
@source "../../../../packages/ui/src/**/*.{ts,tsx}";
@theme inline { --color-teal-50: #f0fdfa; ... --color-teal-900: #134e4a; --color-pink-...; --color-rose-... }
```
(The `@source` line is what lets Tailwind v4 see classes inside the raw-TS `@upllyft/ui` package — a sibling app must repeat it.)

### vercel.json (`apps/web-main/vercel.json`, full)
```json
{
  "buildCommand": "cd ../.. && pnpm turbo build --filter=@upllyft/web-main",
  "installCommand": "cd ../.. && pnpm install",
  "outputDirectory": ".next",
  "framework": "nextjs"
}
```

### Environment variables
There is **no `.env.example`** in `apps/web-main`, at `apps/`, or at the repo root (checked with `ls -a`). Variable names actually read (`grep -rhoE "process\.env\.[A-Z_]+" apps/web-main/src apps/web-main/next.config.ts`):
`API_INTERNAL_URL`, `NEXT_PUBLIC_API_DIRECT`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_MAIN_URL`, `NEXT_PUBLIC_BOOKING_ENABLED`, `NODE_ENV`, `SERVER_AUTH_TIMEOUT_MS`.
`turbo.json` `globalEnv` lists exactly: `NEXT_PUBLIC_API_URL, NEXT_PUBLIC_APP_MAIN_URL, NEXT_PUBLIC_API_DIRECT, NEXT_PUBLIC_BOOKING_ENABLED, API_INTERNAL_URL, SERVER_AUTH_TIMEOUT_MS, NODE_ENV` (turbo tasks: `build` dependsOn `^build`, outputs `.next/**`, `dist/**`; `dev`/`clean` cache false; `lint`, `type-check`).

### Edge gate: `apps/web-main/src/proxy.ts` (Next 16 `proxy` convention, quoted in full minus comments)

```ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
const ACCESS_COOKIE = 'upllyft_access_token';
const REFRESH_COOKIE = 'upllyft_refresh_token';
const PROTECTED_PREFIXES = ['/settings','/community','/booking','/screening','/resources','/cases','/clinic','/clinic-portal'];
const PUBLIC_EXCEPTIONS = ['/cases/intake'];
function matches(pathname: string, prefix: string) { return pathname === prefix || pathname.startsWith(`${prefix}/`); }
function isProtected(pathname: string) {
  if (pathname === '/') return true; // dashboard
  if (PUBLIC_EXCEPTIONS.some((p) => matches(pathname, p))) return false;
  return PROTECTED_PREFIXES.some((p) => matches(pathname, p));
}
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!isProtected(pathname)) return NextResponse.next();
  const hasSession = request.cookies.has(ACCESS_COOKIE) || request.cookies.has(REFRESH_COOKIE);
  if (hasSession) return NextResponse.next();
  const login = request.nextUrl.clone();
  login.pathname = '/login'; login.search = '';
  login.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(login);
}
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:png|svg|ico|jpg|jpeg|webp)$).*)'],
};
```
Note `/org` and `/admin` are **not** in `PROTECTED_PREFIXES`; they rely on client guards (`OrgProtect`, `AdminLayout`). Token validity is deliberately not checked at the edge (file header comment).

Also present: `src/app/robots.ts` (disallow `/api/`, `/settings/`, `/callback/`) and `src/app/sitemap.ts` (static list: `/`, `/login`, `/register`, `/help`, `/privacy-policy`, `/terms-of-service`).

---

## 2. Routing tree (`apps/web-main/src/app`)

`find src/app -type f | sort` (211 files) — grouped. Only files that are not `page.tsx` are called out explicitly.

```
src/app/
├── layout.tsx            (async root layout; see below)      providers.tsx   toast-provider.tsx
├── loading.tsx           (PageSkeleton)                       globals.css     favicon.ico   robots.ts   sitemap.ts
├── page.tsx              (dashboard "/" — role router)
├── login/ register/ forgot-password/ reset-password/ callback/ accept-invitation/ invitations/ account-status/
├── onboarding/page.tsx   (1787-line parent onboarding wizard)
├── feed/ trending/ search/ bookmarks/ messages/ notifications/ help/ care/ legal/[slug]/ privacy-policy/ terms-of-service/
├── settings/{page,billing/page}.tsx
├── profile/{page,edit/page,[id]/page,children/add/page,children/[childId]/edit/page}.tsx
├── children/[childId]/permissions/page.tsx    claim/[token]/page.tsx    consent/{[consentId],complete}/page.tsx
├── moments/{layout,page,insights/page,progress/page,progress/[domain]/page}.tsx
├── admin/                layout.tsx (sidebar+guard) + page.tsx + 17 pages:
│     add-therapists analytics banner-ads care-waitlist clinics clinics/[id] clinics/review content faq legal
│     onboarding-settings organization-commissions organizations resources system users verification
├── org/page.tsx          (resolver)  org/[slug]/layout.tsx (sidebar+OrgProtect) + pages:
│     page(dashboard) hub board bookings communities communities/create events events/create families
│     members members/import members/[memberId] members/[memberId]/holidays resources settings setup
├── clinic/layout.tsx     (AdminSidebar) + pages: page outcomes patients patients/[id] reports revenue settings setup
│     therapists therapists/[id] therapists/schedule tracking
├── clinic-portal/{layout,loading,page,intake/[caseId]/page}.tsx
├── cases/layout.tsx  cases/intake/[token]/page.tsx (public)
│   ├── (cases)/layout.tsx (role guard)  (cases)/(list)/layout.tsx (CasesSidebar) + (list)/{page,leads,new}
│   │   (cases)/[id]/layout.tsx (CaseDetailSidebar + JourneyStepper) + 24 sub-pages
│   │   (assessments[/new,/[recordId],/edit], audit, billing, consents, consultation, discharge, documents,
│   │    escalation, goals, identity, incidents, intake, mdt, milestones, payer, reviews, sessions[...], triage, worksheets)
│   └── (nursery)/layout.tsx (NurseryProvider + top-nav chrome) + nursery/{page,setup,staff,insights,children/[childId],children/[childId]/screening}
├── community/layout.tsx  + page, communities/{page,[id],create,create-clinic}, community/[slug]/events/{page,create},
│     crisis/{page,history,resources,sos,volunteer}, events/{page,[id],create}, posts/{[id],create} (+post-detail-client.tsx),
│     providers/{page,[id]}, questions/{page,[id],ask}
├── screening/layout.tsx  + page, shared, [id]/{questionnaire,report}, insights/{page,new,[id],plan/[planId]} (+ insights/[id]/components/*.tsx ×9)
├── booking/layout.tsx    + page, admin/{commissions,organization-commissions,settings}, book/[therapistId], bookings/{page,[id]},
│     clinics/{page,[id]}, discovery, find-care, invoices (+components/invoice-card.tsx), saved, therapist/{availability,bookings,dashboard,earnings,pricing,profile,settings,setup}, therapists/[id]
└── resources/layout.tsx  loading.tsx + page, [id], assignments, community, contributors, create, library, moderation, my-library, progress, recommendations, shared
```

**Special files present:** `loading.tsx` at root, `resources/`, `clinic-portal/` (each just `<PageSkeleton />`). **No `error.tsx`, `not-found.tsx` or `global-error.tsx` anywhere** (`find src/app -name "error.tsx" -o -name "not-found.tsx"` is empty). Route groups: `cases/(cases)`, `cases/(cases)/(list)`, `cases/(nursery)`. Dynamic segments: `[slug]`, `[id]`, `[memberId]`, `[childId]`, `[token]`, `[caseId]`, `[recordId]`, `[sessionId]`, `[therapistId]`, `[planId]`, `[consentId]`, `[domain]`.

### Root layout (`apps/web-main/src/app/layout.tsx`, quoted minus metadata/JSON-LD)

```tsx
import { cookies } from "next/headers";
import { fetchServerUser } from "@/lib/server-user";
import { Providers } from "./providers";
import { ToastProvider } from "./toast-provider";
import { AppFrame } from "@/components/app-frame";
import "./globals.css";

export const metadata: Metadata = { metadataBase: new URL("https://app.safehaven-upllyft.com"), title: "Upllyft - Neurodivergent Support Platform", ... };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Server-rendered auth (PERFORMANCE_AUDIT.md #35): read the access cookie
  // and start /auth/me here. The promise is streamed to AuthProvider ...
  // Reading cookies makes every route dynamic; this is an authenticated app.
  const token = (await cookies()).get("upllyft_access_token")?.value ?? null;
  const serverUser = token ? fetchServerUser(token) : null;
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@type": "Organization", name: "Upllyft", ... }) }} />
        <Providers serverUser={serverUser}>
          <AppFrame>{children}</AppFrame>
          <ToastProvider />
        </Providers>
      </body>
    </html>
  );
}
```

### Section layouts (per prefix)

| Prefix | File | Kind | What it does |
|---|---|---|---|
| `/admin` | `src/app/admin/layout.tsx` (257 lines, `'use client'`) | sidebar + content | `useRequireAuth()`; `useEffect` → `router.replace('/')` unless `['ADMIN','SUPERADMIN'].includes(user.role)`; renders `<DashboardSkeleton/>` until `isAdmin`; fixed `w-60` sidebar (17 items with inline SVG icons, longest-prefix active match, amber badge from `useClinicReviewCounts(isAdmin)`), footer `Back to App` + `<SignOutButton/>`; `<main className="flex-1 ml-60"><div className="max-w-7xl mx-auto px-6 py-8">` |
| `/org` | `src/app/org/page.tsx` | centred resolver | `GET /organizations/my` → 1 org: `router.replace('/org/<slug>')`; many: picker list; none: empty state (therapists offered `/clinic/setup`) |
| `/org/[slug]` | `src/app/org/[slug]/layout.tsx` (261 lines) | sidebar + content, org-themed | `useQuery(orgKeys.detail(slug))`; wraps in `<OrgProtect slug>`; `style={orgThemeVars(org)}` CSS vars; `/org/<slug>/setup` renders children **without** sidebar; desktop `hidden md:flex w-64` sidebar (10 items: Hub, Dashboard, Members, Clients, Communities, Events, Bookings, Today's Board, Resources, Settings — plain `<a href>`), mobile header + horizontal scroll pill nav (`md:hidden`); `showBackToApp = user?.role !== 'ORGANIZATION'` |
| `/clinic` | `src/app/clinic/layout.tsx` (21 lines) | sidebar + content under shared header | `<AdminSidebar/>` + `<main className="flex-1 p-6 min-w-0 overflow-y-auto">`; pages still wrap themselves in `<AdminShell>` for the role guard |
| `/clinic-portal` | `src/app/clinic-portal/layout.tsx` | server, metadata only | `<div className="min-h-screen bg-gray-50/50">`; pages use `<PortalShell>` |
| `/community` | `src/app/community/layout.tsx` | server, metadata | `<CommunityFrame>` (floating SOS button + crisis dialog) |
| `/cases` | `src/app/cases/layout.tsx` | server, metadata, passthrough | groups: `(cases)/layout.tsx` client role guard (`THERAPIST, EDUCATOR, ADMIN, SUPERADMIN`, else `window.location.replace(APP_URLS.booking)`); `(cases)/(list)/layout.tsx` → `<CasesSidebar/>` + `main p-6 max-w-6xl`; `(cases)/[id]/layout.tsx` → `CaseDetailSidebar` + `JourneyStepper`; `(nursery)/layout.tsx` → `NurseryProvider`, top header with facility `<select>` and 3-tab nav (Roster/Staff/Settings), empty state "You're not part of a nursery yet" |
| `/booking`, `/screening`, `/resources` | `src/app/{booking,screening,resources}/layout.tsx` | server, metadata | `<div className="min-h-screen bg-gray-50/50">`; pages wrap in `BookingShell`/`ScreeningShell`/`ResourcesShell` |
| `/moments` | `src/app/moments/layout.tsx` | client | `<MomentsShell>` |

---

## 3. Providers composition

`apps/web-main/src/app/providers.tsx` (quoted in full):

```tsx
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, NavigationProvider, type LinkComponent } from '@upllyft/api-client';
import type { User } from '@upllyft/types';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useState, type ReactNode } from 'react';
import { MiraProvider } from '@/components/mira/mira-context';

const MiraFab = dynamic(() => import('@/components/mira/mira-fab').then((m) => m.MiraFab), { ssr: false });
const MiraPanel = dynamic(() => import('@/components/mira/mira-panel').then((m) => m.MiraPanel), { ssr: false });

const API_BASE =
  process.env.NEXT_PUBLIC_API_DIRECT === '1' && process.env.NEXT_PUBLIC_API_URL
    ? `${process.env.NEXT_PUBLIC_API_URL}/api`
    : '/api';

export function Providers({ children, serverUser = null }: { children: ReactNode; serverUser?: Promise<User | null> | null }) {
  const router = useRouter();
  const navigate = useCallback((href: string) => router.push(href), [router]);
  const [queryClient] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: { staleTime: 2 * 60 * 1000, gcTime: 30 * 60 * 1000, refetchOnWindowFocus: false, retry: 1 },
      },
    }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <NavigationProvider linkComponent={Link as unknown as LinkComponent} navigate={navigate}>
        <AuthProvider baseURL={API_BASE} serverUser={serverUser}>
          <MiraProvider>
            {children}
            <MiraFab />
            <MiraPanel />
          </MiraProvider>
        </AuthProvider>
      </NavigationProvider>
    </QueryClientProvider>
  );
}
```

Order (outer→inner): `QueryClientProvider` → `NavigationProvider` → `AuthProvider` → `MiraProvider` → `AppFrame` (header + `LegalAcceptanceGate`) → page; `<ToastProvider/>` (`src/app/toast-provider.tsx` = `<Toaster/>` from `@upllyft/ui`) is a sibling of `AppFrame` inside `Providers`. No theme provider (light only; `AuthProvider` sets `document.documentElement.dataset.theme = user.ssoSource` for partner skins — `packages/api-client/src/hooks/useAuth.tsx`). Error boundaries: none at route level; one local `ErrorBoundary` in `src/app/booking/invoices/page.tsx`.

---

## 4. Auth flow (web)

**Cookie / storage names** (`packages/api-client/src/client.ts`): `upllyft_access_token`, `upllyft_refresh_token` (both cookie + localStorage), `upllyft_user` (localStorage snapshot, 24 h TTL — `useAuth.tsx`), `captcha_token` cookie cleared on logout. Cookie domain `.safehaven-upllyft.com` / `.upllyft.com` in prod, host-only on localhost; `SameSite=Lax; path=/`.

**Server-side user** (`apps/web-main/src/lib/server-user.ts`, full):
```ts
const API_ORIGIN = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const TIMEOUT_MS = Number(process.env.SERVER_AUTH_TIMEOUT_MS || 2500);
export async function fetchServerUser(accessToken: string): Promise<User | null> {
  if (!accessToken || isExpired(accessToken)) return null;
  try {
    const res = await fetch(`${API_ORIGIN}/api/auth/me`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    return (await res.json()) as User;
  } catch { return null; }
}
function isExpired(jwt: string): boolean { /* base64url-decode payload, exp*1000 <= Date.now() */ }
```

**Safe redirect** (`apps/web-main/src/lib/safe-next.ts`): `getSafeNext(fallback = '/')` reads `?next=` from `window.location`, accepts only paths starting with a single `/` (rejects `//`, `/\`, schemes).

**Pages**
| Route | File | Notes |
|---|---|---|
| `/login` | `src/app/login/page.tsx` (264 l) | `useAuth().login(email,password)`; `useEffect` redirect to `getSafeNext()` when already authenticated; manual `useState` form; Google via `window.location.href = '/api/auth/google'`; links to `/forgot-password`, `/register` |
| `/register` | `src/app/register/page.tsx` (645 l) | `useRedirectIfAuthenticated('/')`; account-type `Tabs` (parent/professional); professional `Select` role `THERAPIST|EDUCATOR|ORGANIZATION`, `licenseNumber`, `specialization`; captcha via `GET /auth/captcha/generate` → `{image, captchaToken}`; sends `acceptedTermsVersion/acceptedPrivacyVersion/confirmedAgeVersion`; `register(payload)` then `router.push(getSafeNext())` |
| `/forgot-password`, `/reset-password` | `src/app/{forgot,reset}-password/page.tsx` | centred cards ("Check Your Email", "Invalid Reset Link" states) |
| `/callback` | `src/app/callback/page.tsx` (47 l) | OAuth landing: reads `accessToken`/`refreshToken` search params → `setAuthToken`, `setRefreshToken` → `window.location.href='/'` (full reload so AuthProvider re-inits); wrapped in `Suspense` |
| `/accept-invitation` | `src/app/accept-invitation/page.tsx` (90 l) | `GET /organizations/invitations/verify/:token` → if signed in `router.replace('/invitations')`; else link to `/login?next=/invitations` or `/register?email=…&next=/invitations` |
| `/invitations` | `src/app/invitations/page.tsx` | `useRequireAuth`; lists `PENDING`; `acceptInvitation(token)` → `router.push(nextPath ?? '/')` (founding admin gets `/org/<slug>/setup`) |
| `/account-status` | `src/app/account-status/page.tsx` | suspended/deactivated membership explanation (`MembershipStatus` from `AuthResponse`) |

**Client gating patterns**
1. `useRequireAuth()` (`packages/api-client/src/hooks/useRequireAuth.tsx`): `useEffect` → `router.replace('/login')` when `!isLoading && !isAuthenticated`; returns `{...auth, isReady}`. Used in 22 files. `useRedirectIfAuthenticated(redirectTo='/')` is the inverse.
2. **Shell guard pattern** — one per merged section (`booking/components/booking-shell.tsx`, `cases/components/cases-shell.tsx`, `clinic-portal/components/portal-shell.tsx`, `clinic/components/admin-shell.tsx`, `community/components/community-shell.tsx`, `components/moments/moments-shell.tsx`, `resources/components/resources-shell.tsx`, `screening/components/screening-shell.tsx`). `apps/web-main/src/booking/components/booking-shell.tsx` in full:
```tsx
'use client';
import { useEffect, type ReactNode } from 'react';
import { useAuth, APP_URLS } from '@upllyft/api-client';
import { PageSkeleton } from '@upllyft/ui';
export function BookingShell({ children }: { children: ReactNode }) {
  const { user, isLoading, isAuthenticated } = useAuth();
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user)) {
      window.location.replace(`${APP_URLS.main}/login`);
    }
  }, [isLoading, isAuthenticated, user]);
  if (isLoading || !isAuthenticated || !user) {
    return <PageSkeleton />;
  }
  return <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">{children}</main>;
}
```
3. **Role guard** `apps/web-main/src/clinic/components/role-guard.tsx`: `ALLOWED_ROLES = new Set(['ADMIN','SUPERADMIN','THERAPIST'])`; unauthenticated → `window.location.replace(`${APP_URLS.main}/login`)`, wrong role → `APP_URLS.main`; renders `<PageSkeleton className="px-0" />` meanwhile. `AdminShell` (`clinic/components/admin-shell.tsx`) is just `<RoleGuard>{children}</RoleGuard>`.
4. **ADMIN/SUPERADMIN check**: always both values — `['ADMIN','SUPERADMIN'].includes(user?.role || '')` (`src/app/admin/layout.tsx`), `user?.role === 'ADMIN' || user?.role === 'SUPERADMIN'` (`clinic/lib/use-clinic-access.ts`, `components/org/org-protect.tsx`). `CLAUDE.md`: RolesGuard lets SUPERADMIN bypass every `@Roles()`.
5. **Org scope on the client** (`apps/web-main/src/components/org/org-protect.tsx`, 59 l): `useRequireAuth`; `useQuery(myOrganizationsKey(user.id), getMyOrganizations, enabled: !isPlatformAdmin)`; `membership = orgs.find(m => m.organization.slug === slug && m.status === 'ACTIVE')`; `denied` → `router.replace('/')`; `needsSetup = membership.organization.status !== 'ACTIVE' && pathname !== setupPath` → `router.replace('/org/<slug>/setup')`; renders `<DashboardSkeleton/>` until allowed. Slug comes from `useParams()`; org identity is the URL, membership is the API's answer.
6. **Clinic scope on the client** (`apps/web-main/src/clinic/lib/use-clinic-access.ts`, 34 l): `canManageClinic = isPlatformAdmin || practice?.canManageClinic` where `practice` = `useQuery(clinicKeys.practice(), getPracticeStatus, enabled: isTherapist, staleTime 5 min)`; `needsPractice = isTherapist && practice?.status === 'NONE'`. The actual clinicId is never on the client: `CLAUDE.md` "`resolveClinicScope()` pulls `clinicId` off the JWT"; `User.clinic` (`packages/types/src/user.ts`) carries `{id,name,logoUrl,bannerUrl,primaryColor,...}` for branding.
7. **Role landing** (`src/app/page.tsx`): `USER` → parent dashboard (after `GET /onboarding/status`; incomplete → `/onboarding`); `THERAPIST|EDUCATOR` → `TherapistDashboard`; `ORGANIZATION` → `router.replace('/org/<primaryOrganization().slug>/hub')`; `ssoSource==='onevoice'` → `APP_URLS.community`.
8. **Sign-out** (`src/components/sign-out-button.tsx`): `await logout(); window.location.href = '/login'` (full navigation to drop all caches).

---

## 5. Data-fetching conventions

**Query-key factory** — `apps/web-main/src/clinic/lib/query-keys.ts` (full):
```ts
export const clinicKeys = {
  all: ['clinic'] as const,
  dashboardSummary: () => [...clinicKeys.all, 'dashboard', 'summary'] as const,
  todaySessions: () => [...clinicKeys.all, 'dashboard', 'today-sessions'] as const,
  clinic: () => [...clinicKeys.all, 'clinic'] as const,
  therapistOptions: () => [...clinicKeys.all, 'therapists', 'options'] as const,
  therapistDirectory: (params: unknown) => [...clinicKeys.all, 'therapists', 'directory', params] as const,
  therapistDetail: (id: string) => [...clinicKeys.all, 'therapists', id] as const,
  therapistSchedule: (id: string, range: unknown) => [...clinicKeys.all, 'therapists', id, 'schedule', range] as const,
  therapistSessionTypes: (userId: string) => [...clinicKeys.all, 'therapists', 'session-types', userId] as const,
  therapistCredentials: (id: string) => [...clinicKeys.all, 'therapists', id, 'credentials'] as const,
  consolidatedSchedule: (params: unknown) => [...clinicKeys.all, 'schedule', params] as const,
  patients: (params: unknown) => [...clinicKeys.all, 'patients', params] as const,
  patientDetail: (id: string) => [...clinicKeys.all, 'patients', id] as const,
  patientOutcome: (id: string) => [...clinicKeys.all, 'patients', id, 'outcome'] as const,
  tracking: (date: string) => [...clinicKeys.all, 'tracking', date] as const,
  clinicRevenue: (period: string) => [...clinicKeys.all, 'revenue', period] as const,
  therapistRevenue: (id: string, period: string) => [...clinicKeys.all, 'revenue', 'therapist', id, period] as const,
  outcomeSummary: () => [...clinicKeys.all, 'outcomes', 'summary'] as const,
  goalProgress: () => [...clinicKeys.all, 'outcomes', 'goals'] as const,
  screeningTrends: () => [...clinicKeys.all, 'outcomes', 'screening'] as const,
  patientOutcomes: (params: unknown) => [...clinicKeys.all, 'outcomes', 'patients', params] as const,
  practice: () => [...clinicKeys.all, 'practice'] as const,
};
```
Org equivalent (`src/lib/api/organizations.ts` 168–186): `myOrganizationsKey(userId) => ['organizations','my',userId]`; `orgKeys = { all(slug): ['org',slug], detail, stats, communities, events, activity, setup, myFacilities(): ['facilities','mine'] }`.

**API layer**: plain async functions over `apiClient` (axios) in `src/lib/api/*.ts` (admin, banner-ads, bookmarks, care, claims, feeds, marketplace, messaging, mira, moments, onboarding, organizations, permissions, posts, profiles, search) and per-section `src/<section>/lib/...` (e.g. `src/clinic/lib/admin-api.ts`, 952 lines, ~45 exported functions). Pattern: `const { data } = await apiClient.get<T>('/path'); return data;`.

**List query with keepPreviousData** (`src/app/clinic/patients/page.tsx` 79–96):
```tsx
const patientParams = { page, limit: 20, search: search || undefined, status: statusFilter.length > 0 ? statusFilter : undefined, therapistId: therapistFilter || undefined };
const patientsQuery = useQuery({
  queryKey: clinicKeys.patients(patientParams),
  queryFn: () => getPatients(patientParams),
  placeholderData: keepPreviousData,
});
const therapistsQuery = useQuery({ queryKey: clinicKeys.therapistOptions(), queryFn: getTherapists, staleTime: 5 * 60 * 1000 });
// Debounced search: setTimeout 300 ms → setSearch(searchInput); setPage(1)
```
Hook-wrapped variant (`src/hooks/use-admin.ts`):
```ts
export function useAdminUsers(params?: { role?: string; status?: string; search?: string; page?: number }) {
  return useQuery({ queryKey: ['admin', 'users', params], queryFn: () => adminApi.getAdminUsers(params), placeholderData: keepPreviousData });
}
export function useVerifyUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status, notes }: { userId: string; status: 'VERIFIED' | 'REJECTED'; notes: string }) => adminApi.verifyUser(userId, status, notes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'verification'] });
      qc.invalidateQueries({ queryKey: ['admin', 'verification-stats'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      qc.invalidateQueries({ queryKey: ['admin', 'moderation-stats'] });
    },
  });
}
```
**Mutation with toast + cache write** (`src/app/org/[slug]/setup/page.tsx` 68–88):
```tsx
const save = useMutation({
  mutationFn: (payload: OrgSetupUpdate) => updateOrgSetup(slug, payload),
  onSuccess: (next) => qc.setQueryData(orgKeys.setup(slug), next),
  onError: (e: any) => toast({ title: e?.response?.data?.message ?? 'Could not save', variant: 'destructive' }),
});
const submit = useMutation({
  mutationFn: () => submitOrgSetup(slug),
  onSuccess: (next) => { onSaved(next); qc.invalidateQueries({ queryKey: myOrganizationsKey(user?.id) }); toast({ title: 'Submitted for review', description: '…' }); },
  onError: (e: any) => toast({ title: e?.response?.data?.message ?? 'Could not submit', variant: 'destructive' }),
});
```
Error message convention everywhere: `err?.response?.data?.message || 'fallback'`.

**Pagination envelope expected from the API** — two shapes coexist:
- Clinic/admin lists (`src/clinic/lib/admin-api.ts` 44–52): `PaginatedResponse<T> { data: T[]; meta: { total; page; limit; totalPages } }` — used by `getPatients`, consumed as `result.data`, `result.meta`.
- `packages/types/src/api.ts`: `PaginatedResponse<T> { data: T[]; total; page; limit; totalPages }` (flat). The clinic page does not import this one.
- Many org endpoints return bare arrays (`getOrgMembers(): Promise<OrgMember[]>`).

**Older pattern still present** in the org workspace: `useEffect` + `useState` fetching (`src/app/org/[slug]/members/page.tsx` 60: `useEffect(() => { fetchMembers(); }, [slug])`, same in families/bookings/board/events/communities/settings). `CLAUDE.md` says new code must use TanStack Query; the setup wizard, hub, dashboard and resources pages already do.

---

## 6. packages/api-client

Files: `package.json`, `tsconfig.json`, `src/{auth.ts, billing.ts, client.ts, display-name.ts, index.ts, nav-config.ts, notifications.ts}`, `src/hooks/{useAuth.tsx, useNavigation.tsx, useNotifications.tsx, useRegion.tsx, useRequireAuth.tsx}`.

`packages/api-client/package.json`: `"main"/"types"/"exports["."]": "./src/index.ts"`; `dependencies: { "axios": "^1.7.0" }`; `peerDependencies: { "next": ">=14.0.0", "react": "^18.0.0 || ^19.0.0" }`; `devDependencies: { "@types/node": "^22.0.0", "@types/react": "^19.0.0", "@upllyft/config": "workspace:*", "@upllyft/types": "workspace:*", "next": "^16.0.0", "react": "^19.0.0", "typescript": "^5.7.0" }`; scripts `type-check`, `clean`.

`src/index.ts` (full):
```ts
export { apiClient, setAuthToken, setRefreshToken, initializeApiClient, getStoredTokens, clearStoredTokens } from './client';
export { login, logout, register, refreshToken, getCurrentUser } from './auth';
export type { LoginPayload, RegisterPayload, AuthResponse, RefreshResponse, MembershipStatus } from './auth';
export { AuthProvider, useAuth } from './hooks/useAuth';
export { useRequireAuth, useRedirectIfAuthenticated } from './hooks/useRequireAuth';
export { useNotifications, type UseNotificationsReturn } from './hooks/useNotifications';
export { useRegion, type RegionContextValue } from './hooks/useRegion';
export { NavigationProvider, useNavigation, toLocalHref, type LinkComponent, type LinkLikeProps, type NavigationContextValue } from './hooks/useNavigation';
export { APP_URLS, getNavItems, type AppName, type GlobalNavItem } from './nav-config';
export { firstNameOf } from './display-name';
export type { Notification, NotificationsResponse } from './notifications';
export { getNotifications, getUnreadCount, markAsRead, markAllAsRead, deleteNotification } from './notifications';
export * from './billing';
```

**Axios client** (`src/client.ts`, 284 l):
- `defaultBaseURL = typeof window !== 'undefined' ? '/api' : 'https://upllyftapi-production.up.railway.app/api'`; `axios.create({ baseURL, withCredentials: true, headers: {'Content-Type': 'application/json'} })`; `initializeApiClient(baseURL)` mutates `defaults.baseURL` (called by `AuthProvider`).
- Request interceptor: if no `Authorization` header, token = cookie `upllyft_access_token` || (cookie refresh present ? localStorage access : null) — localStorage is ignored when cookies are gone (sibling-origin logout safety).
- Response interceptor: on `401` && !`_retry` && url not `/auth/refresh`: load `storedRefreshToken` (cookie → localStorage); if `isRefreshing`, push into `failedQueue` and replay after; else `POST /auth/refresh {refreshToken}` → `setAuthToken(data.accessToken)`, `processQueue(null)`, retry original via `withCurrentToken()`; on failure `processQueue(err)`, `clearStoredTokens()`, reject (no hard redirect — `useRequireAuth` handles it).
- `setAuthToken` / `setRefreshToken` write axios default header + localStorage + cookie; `getStoredTokens()` treats cookies as source of truth and wipes stale localStorage; `clearStoredTokens()` clears module var, header, both storages, `upllyft_user`, `captcha_token`.

**auth.ts**: `login`, `register`, `logout` (clears local state first, then best-effort `POST /auth/logout {refreshToken}`), `refreshToken`, `getCurrentUser` (`GET /auth/me`). `RegisterPayload { email, password, name, role?, captcha, captchaToken?, licenseNumber?, specialization?, yearsOfExperience?, organization?, bio?, acceptedTermsVersion?, acceptedPrivacyVersion?, confirmedAgeVersion? }`; `AuthResponse { user, accessToken, refreshToken, membershipStatus?, message? }`; `MembershipStatus { hasActiveMemberships, hasSuspendedMemberships, hasDeactivatedMemberships, suspendedOrganizations[], deactivatedOrganizations[] }`.

**useAuth.tsx** context type (quoted):
```ts
export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** True while a background revalidation of the cached user is in flight. */
  isRevalidating: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: authApi.RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}
interface AuthProviderProps { children: ReactNode; baseURL?: string; serverUser?: Promise<User | null> | null; }
```
Hydration sequence: `useLayoutEffect` applies the `upllyft_user` snapshot (24 h TTL) if tokens exist → `useEffect` (once): `initializeApiClient(baseURL)`; hydrate tokens; if access token unexpired and `serverUser` promise given, `await serverUser` and adopt it; else `getCurrentUser()`; on failure try `refreshToken()` then `getCurrentUser()`; else clear. `useAuth()` throws outside the provider.

**nav-config.ts**:
```ts
const MAIN_URL = process.env.NEXT_PUBLIC_APP_MAIN_URL || (isProd ? 'https://app.safehaven-upllyft.com' : 'http://localhost:3000');
export const MERGED_PREFIX = { community: '/community', screening: '/screening', booking: '/booking', resources: '/resources', cases: '/cases', admin: '/clinic', portal: '/clinic-portal' } as const;
export const APP_URLS = { main: MAIN_URL, community: `${MAIN_URL}/community`, screening: …, booking: …, resources: …, cases: …, admin: `${MAIN_URL}/clinic`, portal: `${MAIN_URL}/clinic-portal` } as const;
export type AppName = keyof typeof APP_URLS;
export interface GlobalNavItem { label: string; app: AppName; href: string; children?: { label; href }[] }
export function getNavItems(role: string, ssoSource?: string | null): GlobalNavItem[]  // role-branched menu; ORGANIZATION/EDUCATOR get "Nursery"; SUPERADMIN gets Admin + Clinic; THERAPIST/EDUCATOR/ADMIN get "Clinic" → APP_URLS.admin
```

**useNavigation.tsx**: `NavigationProvider({ linkComponent, navigate })` provides `{ Link, go(href) }`; `go` converts same-origin absolute URLs to paths via `toLocalHref(href)` and calls `navigate`, otherwise `window.location.href`. `toLocalHref` is client-only (`new URL(href, window.location.origin)`). Default context uses `<a href>` + hard navigate so `@upllyft/ui` works without Next.

---

## 7. packages/types

Files: `package.json` (`main/types/exports → ./src/index.ts`, devDeps `@upllyft/config`, `typescript ^5.7.0`), `tsconfig.json`, `src/{api, child, clinical-template, community, facility, index, organization, region, resource-journey, screening, session, therapist-taxonomy, user, worksheet}.ts`. `src/index.ts` is `export * from` each of those 13 files.

**User** (`packages/types/src/user.ts`, full types):
```ts
export enum UserRole { USER='USER', THERAPIST='THERAPIST', EDUCATOR='EDUCATOR', ORGANIZATION='ORGANIZATION', ADMIN='ADMIN', SUPERADMIN='SUPERADMIN', MODERATOR='MODERATOR', BILLING='BILLING' }
export enum VerificationStatus { PENDING='PENDING', APPROVED='APPROVED', REJECTED='REJECTED' }
export interface User {
  id: string; email: string; name?: string; role: UserRole; avatar?: string; bio?: string; phone?: string;
  location?: string; city?: string | null; state?: string | null; country?: string; preferredRegion?: string;
  /** Origin of the account, e.g. "onevoice" for users provisioned via OneVoice SSO. */
  ssoSource?: string | null;
  isVerified: boolean; verificationStatus: VerificationStatus; createdAt: string; updatedAt: string;
  clinic?: { id: string; name: string; logoUrl?: string | null; bannerUrl?: string | null; primaryColor?: string | null; secondaryColor?: string | null; accentColor?: string | null } | null;
}
export interface UserProfile extends User { children?: Child[]; followersCount: number; followingCount: number; postsCount: number; }
export interface PostAuthor { id; name; avatar?; role: UserRole; isVerified: boolean }
```
**Envelopes** (`packages/types/src/api.ts`, full):
```ts
export interface ApiResponse<T> { data: T; message?: string; statusCode: number; }
export interface PaginatedResponse<T> { data: T[]; total: number; page: number; limit: number; totalPages: number; }
export interface ApiError { message: string; statusCode: number; error?: string; }
export interface LoginRequest { email; password }   export interface RegisterRequest { email; password; name; role? }
export interface AuthTokens { accessToken: string; refreshToken?: string; }
export interface LoginResponse { user: User; tokens: AuthTokens; }
```
(Note: the live API returns `{ user, accessToken, refreshToken }` per `packages/api-client/src/auth.ts` `AuthResponse`, not `LoginResponse`; the shared `PaginatedResponse` is flat while the clinic API's is `{data, meta}` — **(inferred)** these shared envelope types are legacy and not the real contract.)

**Organization** (`src/organization.ts`, full): `interface Organization { id; name; slug; logo?; description?; region?; createdAt; updatedAt }` — thin; the rich org types (`OrgDetails`, `OrgStatus`, `MyOrgMembership`, `OrgSetup`, `OrgMember`, `OrgInvitation`, `OrgFacility`) live in `apps/web-main/src/lib/api/organizations.ts`, and `OrgKind` lives in `facility.ts`.

**Facility** (`src/facility.ts`, 141 l): `FacilityType = 'CLINIC'|'NURSERY'|'SCHOOL'`; `OrgKind = 'CLINIC_GROUP'|'NURSERY_GROUP'|'SCHOOL_GROUP'|'NGO'|'PLATFORM'`; `LicenseAuthority = 'DHA'|'DOH'|'MOHAP'|'KHDA'|'ADEK'|'MOE'|'OTHER'`; `DATA_SCOPES = ['OBSERVATIONS_ONLY','SCREENING_SHARED','CLINICAL_SUMMARY','FULL_CLINICAL']`; `FacilityCapabilities { canCreateCase, canDiagnose, canWriteClinicalNotes, canScreen, canObserve, canRaiseConcern, canBill, maxDataScope, validAuthorities }`; `FACILITY_CAPABILITIES: Record<FacilityType, FacilityCapabilities>`; helpers `facilityCan`, `scopeAtLeast`, `scopeAllowedFor`, `authorityValidFor`, `defaultScopeFor`. Mirrored in the API (`CLAUDE.md` Tenancy, parity script).

Other families (export names): `child.ts` → `Child`; `screening.ts` → `Domain`, `AssessmentStatus`, `DomainScore`, `Assessment`, `AssessmentResult`, `Question`, `QuestionOption`; `session.ts` → `SessionStatus`, `Availability`, `TherapistProfile`, `Session`, `Booking`; `worksheet.ts` → `WorksheetType/Status`, `Worksheet`, `WorksheetAssignment`…; `community.ts` → `PostType`, `Post`, `Comment`, `Community`, `Event`; `region.ts` → `SupportedCountry`, `ServiceModel`, `RegionConfig`, `REGION_CONFIGS`, `getRegionConfig`, `isSupportedCountry`; `clinical-template.ts` (202 l) → `TherapyDiscipline`, `ClinicalActivityType`, `ClinicalField/Section/TemplateSchema/Template`, `ClinicalAnswers`, `ClinicalInsights`, `ClinicalCatalogEntry`…; `therapist-taxonomy.ts` → `DEPARTMENTS`, `DEPARTMENT_OPTIONS`, `DURATION_PRESETS`, `LICENSE_AUTHORITIES_UAE`; `resource-journey.ts` → `JOURNEY_DOMAINS`, `JourneyDomain`, `JOURNEY_DOMAIN_COLORS`, `JourneyItemStatus`, `HELP_LABELS`, `ENGAGEMENT_LABELS`, `HELP_COLORS`.

---

## 8. Layout shells, navigation, screen inventory

**`apps/web-main/src/components/app-frame.tsx`** (full, 53 l):
```tsx
'use client';
import { AppHeader } from '@upllyft/ui';
import type { AppName } from '@upllyft/api-client';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { LegalAcceptanceGate } from '@/components/legal/legal-acceptance';
const NO_HEADER_PREFIXES = ['/login','/register','/forgot-password','/reset-password','/callback','/accept-invitation','/onboarding','/admin','/org'];
const MERGED_SECTIONS: Array<[prefix: string, app: AppName]> = [
  ['/community','community'], ['/screening','screening'], ['/booking','booking'], ['/resources','resources'],
  ['/cases','cases'], ['/clinic','admin'], ['/clinic-portal','portal'],
];
export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const hideHeader = NO_HEADER_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const currentApp: AppName = MERGED_SECTIONS.find(([p]) => pathname === p || pathname.startsWith(`${p}/`))?.[1] ?? 'main';
  return (
    <>
      {!hideHeader && <AppHeader currentApp={currentApp} />}
      {children}
      <LegalAcceptanceGate />
    </>
  );
}
```

**AppHeader** (`packages/ui/src/layouts/AppHeader.tsx`): props `{ currentApp?: AppName; localNavItems?; logo?; onSOSClick?; messagesHref?; unreadMessages? }`; uses `useAuth`, `useNavigation`, `getNavItems(role, ssoSource)`; `sticky top-0 z-50 bg-white/80 backdrop-blur-md`; desktop nav `hidden md:flex`, hamburger `md:hidden` with `aria-label="Toggle navigation menu"`, dropdown panel `md:hidden` when `mobileNavOpen`; `NotificationBell`, `SOSButton`, avatar `DropdownMenu`. Other ui layouts: `Sidebar` (`layouts/Sidebar.tsx`, collapsible `w-16`/`w-60`, `SidebarItem {label, href, icon, active?}` — **not used by web-main**, which hand-rolls its sidebars), `PageContainer` (`max-w-7xl mx-auto px-4 sm:px-6 py-6`), `PageSkeleton` (`aria-busy aria-live="polite"`, header + 4 stat tiles + N blocks). Local skeletons: `src/components/skeletons.tsx` exports `DashboardSkeleton, LinesSkeleton, RowsSkeleton, ListSkeleton, DetailSkeleton, FormSkeleton, CardsSkeleton, ThreadSkeleton`.

**Layout patterns by section**
| Section | Pattern | Sidebar source | Header |
|---|---|---|---|
| `/admin` | fixed left sidebar (w-60) + content `max-w-7xl`, own chrome | inline in `admin/layout.tsx` | none (hidden by AppFrame); logo + "Admin Console" in sidebar |
| `/org/[slug]` | desktop fixed sidebar (w-64, org-coloured) + mobile header + pill nav; content `max-w-6xl` | inline in `org/[slug]/layout.tsx` | none (hidden); `/org/[slug]/setup` = no sidebar, centred `max-w-3xl` stepper |
| `/clinic` | shared top AppHeader + sticky sidebar (w-60) + content `p-6` | `clinic/components/admin-sidebar.tsx` (adminOnly items filtered by `useClinicAccess`) | AppHeader `currentApp="admin"` |
| `/cases` list | AppHeader + `CasesSidebar` | `cases/components/cases-sidebar.tsx` | AppHeader |
| `/cases/[id]` | AppHeader + `CaseDetailSidebar` + `JourneyStepper` | `cases/components/case-detail-sidebar.tsx` | AppHeader |
| `/cases/nursery` | AppHeader + section top-bar with facility select + 3 tabs | inline in `(nursery)/layout.tsx` | AppHeader |
| `/booking`, `/screening`, `/resources`, `/community`, `/clinic-portal`, `/moments`, `/` | AppHeader + content container (`max-w-7xl mx-auto px-4 sm:px-6 py-8`) via `*Shell` | none | AppHeader |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/callback`, `/accept-invitation` | centred card / split marketing panel (login has `features` list) | none | none |
| `/onboarding` | full-screen stepper (6 steps) | none | none |

### SCREEN INVENTORY

Legend — Auth: `P`=proxy edge cookie check, `RA`=`useRequireAuth`, `S`=section Shell guard, roles in caps. Data: endpoint prefix or API module.

**/org**
| Route | Purpose | Layout | Auth / role | Data source |
|---|---|---|---|---|
| `/org` | Resolve "my organisation" → redirect/picker/empty | centred | `useAuth`; any role | `GET /organizations/my` (`lib/api/organizations.ts`) |
| `/org/[slug]` | Org dashboard: stats, facilities, communities, events, activity | org sidebar | `OrgProtect` (ACTIVE member or ADMIN/SUPERADMIN) | `orgKeys.detail/stats/communities/events/activity`, `GET /facilities` |
| `/org/[slug]/hub` | Landing for ORGANIZATION accounts: 4 stat tiles (Approvals, Intake, Communities, Events), "Clinic Management" checklist (Settings, Members, Clients, Communities, Events), "Explore Upllyft" links | org sidebar | `OrgProtect` | `orgKeys.detail`, `orgKeys.stats` |
| `/org/[slug]/setup` | 4-step onboarding wizard + IN_REVIEW/SUSPENDED/INVITED/ACTIVE panels | centred stepper, **no sidebar** | `OrgProtect` (members of non-ACTIVE org are forced here) | `GET/PATCH /organizations/:slug/setup`, `POST …/setup/submit`, `POST …/asset`, `PATCH …/settings`, invite + `/onboarding` import |
| `/org/[slug]/members` | Member table, invite form (email/name/role/branch/note/memberType), bulk invite modal, approve/suspend/deactivate/reactivate | org sidebar | `OrgProtect` | `GET /organizations/:slug/members`, invite/approve/suspend… (`useEffect` fetch) |
| `/org/[slug]/members/import` | Spreadsheet therapist import | org sidebar | `OrgProtect` | `TherapistImport apiBase=/organizations/:slug/onboarding` (`lib/api/onboarding.ts`) |
| `/org/[slug]/members/[memberId]` | Member detail/edit (1046 l): therapist profile, credentials, availability, session types | org sidebar | `OrgProtect` | `getOrgMember`, `getMemberTherapistProfile`, `saveMember*`, `*MemberCredential` |
| `/org/[slug]/members/[memberId]/holidays` | Leave records (upcoming, days off, next unavailable) | org sidebar | `OrgProtect` | `getMemberLeave/addMemberLeave/removeMemberLeave` |
| `/org/[slug]/families` | "Clients": intake submissions, assign therapist, grant platform access, documents, intake link | org sidebar | `OrgProtect` | `getOrgFamilies`, `getOrgFamilyDetail`, `assignOrgFamilyTherapist`, `grantOrgFamilyAccess`, `createOrgFamilyIntakeLink`, family documents |
| `/org/[slug]/bookings` | Calendar of org bookings by therapist | org sidebar | `OrgProtect` | `getOrgBookingsCalendar`, `getOrgTherapists` |
| `/org/[slug]/board` | Today's Board (today's calendar events) | org sidebar | `OrgProtect` | `getOrgBookingsCalendar` |
| `/org/[slug]/communities`, `/communities/create` | Org communities list / create | org sidebar | `OrgProtect` | `getOrgCommunities`, `createOrgCommunity` |
| `/org/[slug]/events`, `/events/create` | Events list (live/upcoming/past) / create | org sidebar | `OrgProtect` | `getOrgEvents`, `createOrgEvent` (`POST /events`) |
| `/org/[slug]/resources` | Org resource library manager | org sidebar | `OrgProtect` + `useAuth` | `ResourceManager` component, `getOrganization`, `getMyOrganizations` |
| `/org/[slug]/settings` | Org details + branding (colours, logo, banner) | org sidebar | `OrgProtect` | `updateOrgSettings`, `uploadOrgAsset` |

**/clinic** (all pages wrap `<AdminShell>` → `RoleGuard` ADMIN/SUPERADMIN/THERAPIST; proxy `P`)
| Route | Purpose | Layout | Auth | Data |
|---|---|---|---|---|
| `/clinic` | Clinic dashboard (summary tiles, today's sessions, practice-setup prompt) | AppHeader + AdminSidebar | `AdminShell`, `useClinicAccess` | `clinicKeys.dashboardSummary/todaySessions/practice` |
| `/clinic/setup` | Therapist "set up my practice" | same | `AdminShell`, `useClinicAccess` | `setupPractice`, `getPracticeStatus` |
| `/clinic/patients` | Patient list: search (debounced), status multi-filter, therapist filter, table or intake-card view, pagination | same | `AdminShell` | `getPatients` (`{data, meta}`), `getTherapists` |
| `/clinic/patients/[id]` | Patient detail with `Tabs` (demographics, health, cases, consent panel, recharts) | same | `AdminShell` | `clinicKeys.patientDetail`, consent API |
| `/clinic/therapists` | Therapist directory (keepPreviousData), add-therapist modal | same | `AdminShell` (adminOnly nav) | `getTherapistDirectory`, `createTherapist` |
| `/clinic/therapists/[id]` | Therapist detail `Tabs`: schedule, session types, credentials | same | `AdminShell` | `therapistDetail/Schedule/SessionTypes/Credentials` |
| `/clinic/therapists/schedule` | Consolidated schedule | same | `AdminShell` | `getConsolidatedSchedule` |
| `/clinic/tracking` | Today's Board — appointment statuses | same | `AdminShell` | `getTrackingAppointments`, `updateTrackingStatus` |
| `/clinic/outcomes` | Outcome summary, goal progress, screening trends, patient outcomes table (recharts) | same | `AdminShell` | `clinicKeys.outcomeSummary/goalProgress/screeningTrends/patientOutcomes` |
| `/clinic/reports` (`/clinic/revenue` is a thin alias page) | Revenue by period / therapist (recharts, table) | same | `AdminShell` (adminOnly) | `getClinicRevenue`, `getTherapistRevenue` |
| `/clinic/settings` | Clinic profile/branding settings | same | `AdminShell` (adminOnly) | `getClinic`, `updateClinic` |

**/admin** (layout guard ADMIN/SUPERADMIN; no proxy protection; own sidebar; all via `hooks/use-admin.ts` → `lib/api/admin.ts` unless noted)
| Route | Purpose | Data |
|---|---|---|
| `/admin` | Admin Dashboard: platform/community/engagement/moderation stats, trends, recent activity | `useAdminStats`, `useCommunityStats`, … |
| `/admin/users` | User Management: `Table`, role change, ban (`AlertDialog`), pagination | `useAdminUsers(params)` keepPreviousData, `useUpdateUserRole`, `useBanUser` |
| `/admin/content` | Content moderation queue (`Table`, `Dialog`) | `useFlaggedContent`, `useModerateContent` |
| `/admin/resources` | Platform resources | resources API |
| `/admin/verification` | Verification queue (`Table`, pagination, `Dialog`) | `useVerificationQueue`, `useVerifyUser` |
| `/admin/analytics` | Analytics (range) | `useAnalytics(range)` |
| `/admin/organizations` | Organizations: status filter + counts, Create Organization (name, kind, adminEmail, adminName, description → INVITED + invite email), Onboard nursery (org + first site + admin), review dialog (ACTIVATE/SEND_BACK/SUSPEND/REACTIVATE + note), resend invite | `useOrganizations`, `useCreateOrganization`, `useOnboardNursery`, `useReviewOrganization`, `useResendOrganizationInvite` |
| `/admin/clinics` | "Clinics (B2B SaaS)": list + create clinic (Organization Parent, Clinic Name, Clinic Admin Email, email/phone/address) | `useClinics`, `useCreateClinic`, `useOrganizations` |
| `/admin/clinics/[id]` | Clinic detail (`Dialog`) | `lib/api/admin.ts` |
| `/admin/clinics/review` | Clinic approvals (compliance queue) | `useClinicReviewQueue`, `useSetClinicCompliance` |
| `/admin/care-waitlist` | Families who found no provider (recruitment signal) | `useQuery` + `lib/api/care.ts` |
| `/admin/add-therapists` | Bulk therapist import (platform-level) | `TherapistImport` |
| `/admin/faq` | Help Center editor | `useQuery/useMutation` |
| `/admin/legal` | Legal documents versions | `useQuery/useMutation`, `useAuth` |
| `/admin/onboarding-settings` | Toggle parent/therapist onboarding | `getOnboardingSettings/updateOnboardingSettings` (`lib/api/organizations.ts`) |
| `/admin/organization-commissions` | Per-org commission % (`Table`) | `getOrganizationsWithCommission`, `updateOrganizationCommission` |
| `/admin/banner-ads` | Banner ads CRUD (`Table`, `Dialog`, `AlertDialog`) | `useBannerAds`, `useCreate/Update/DeleteBannerAd` |
| `/admin/system` | System settings | `useSystemSettings`, `useUpdateSystemSettings` |

**Auth / entry**
| Route | Purpose | Layout | Auth | Data |
|---|---|---|---|---|
| `/login` | Email/password + Google; honours `?next=` | split card, no header | `useAuth` redirect-if-authed | `POST /auth/login`, `/api/auth/google` redirect |
| `/register` | Parent or professional sign-up with captcha, legal versions | card with `Tabs`, no header | `useRedirectIfAuthenticated` | `GET /auth/captcha/generate`, `POST /auth/register` |
| `/forgot-password`, `/reset-password` | Password reset request / set | centred card | public | auth API |
| `/callback` | OAuth token landing | centred spinner | public | none |
| `/accept-invitation` | Verify org invitation token, route to login/register/invitations | centred card | `useAuth` | `GET /organizations/invitations/verify/:token` |
| `/invitations` | Accept/decline pending org invitations | AppHeader + card | `RA` | `GET /organizations/invitations/my`, accept/decline |
| `/onboarding` | Parent onboarding (6 steps: goals → child → concerns → preferences → … → recommendation; Mira hand-off via `localStorage.mira_onboarding_handoff`) | full-screen stepper, no header | `RA` | `GET /onboarding/status`, `completeOnboarding` (`lib/api/profiles.ts`) |
| `/` ("dashboard") | Role router → `ParentDashboard` / `TherapistDashboard` / org hub redirect / onboarding redirect | AppHeader + `max-w-7xl` | `P` + `useAuth` | `GET /onboarding/status`, `GET /organizations/my` |

**Other sections (one line each)**
- `/community/**` — feed, communities, events, posts, questions, providers, crisis (SOS); `CommunityFrame` layout + `CommunityShell` guard; data `src/community/lib/api/*`, hooks `src/community/hooks/*` (infinite queries). Proxy-protected.
- `/screening/**` — Milestone Map screenings (`[id]/questionnaire`, `[id]/report`), AI insights (`insights/[id]` with 8 tab components), shared; `ScreeningShell`; recharts via `next/dynamic`. Proxy-protected.
- `/booking/**` — parent find-care/discovery/book/bookings/invoices/saved; therapist dashboard/availability/pricing/earnings/setup; admin commissions/settings; `BookingShell`; gated by `BOOKING_ENABLED`. Proxy-protected.
- `/resources/**` — library, my-library, create, assignments, moderation, contributors, progress, recommendations, shared, community; `ResourcesShell`; `resources/journey/hooks.ts` uses keepPreviousData; has its own `loading.tsx`.
- `/cases/**` — professional case management (list/leads/new, 24 case sub-pages), nursery roster/staff/insights/setup under `(nursery)`, public `intake/[token]`. Role-gated layouts.
- `/clinic-portal/**` — parent-side view of clinic records (sessions, reports, home activities, forms, consent, intake form); `PortalShell` (USER only; other roles get a "Go to Cases" pointer).
- `/moments/**` — parent "Everyday Moments" tracker; `MomentsShell`.
- Misc: `/feed`, `/trending`, `/search`, `/bookmarks`, `/messages`, `/notifications`, `/help`, `/care`, `/settings[/billing]`, `/profile/**`, `/children/[childId]/permissions`, `/claim/[token]`, `/consent/**`, `/legal/[slug]`, `/privacy-policy`, `/terms-of-service`.

---

## 9. UX patterns

**Forms.** No `react-hook-form`/`zod` usage in web-main (see §1); every form is controlled `useState` + manual validation + `apiClient`/`useMutation`. Representative submit handler, `src/app/login/page.tsx` 78–96:
```tsx
async function handleSubmit(e: React.FormEvent) {
  e.preventDefault();
  setError('');
  setSubmitting(true);
  try {
    await login(email, password);
    router.push(getSafeNext());
  } catch (err: any) {
    setError(err?.response?.data?.message || 'Invalid email or password');
  } finally {
    setSubmitting(false);
  }
}
```
Draft-object pattern in the org wizard (`org/[slug]/setup/page.tsx`): `type Draft = Required<{[K in keyof OrgSetupUpdate]: string}>`, `const set = (key) => (e) => setDraft({...draft, [key]: e.target.value})`, `saveAndGo(fields, nextStep)` posts only the step's fields. Field markup: `<Label htmlFor>` + `<Input id>`/`<Textarea>` from `@upllyft/ui`, native `<select>` for enums. The only zod schema in the repo is in `apps/mobile/app/(auth)/signup.tsx` (`z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8), role: z.enum(['THERAPIST','EDUCATOR','ORGANIZATION']).optional(), … })` with `useForm({ resolver: zodResolver(signupSchema) })`); `@upllyft/ui` exports RHF wrappers `Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage, useFormField` (`packages/ui/src/components/form.tsx`) that a new app could adopt — **(inferred)** the CLAUDE.md "RHF + Zod" statement describes intent/mobile, not current web-main practice.

**Loading.** Route `loading.tsx` → `<PageSkeleton/>`; shells render `PageSkeleton` while auth resolves; pages use `src/components/skeletons.tsx` (`RowsSkeleton rows={6}` for tables, `FormSkeleton` for wizards, `DashboardSkeleton` for layouts, `DetailSkeleton`, `ListSkeleton`, `CardsSkeleton`). `isPending` from TanStack drives them. `PageSkeleton` sets `aria-busy="true" aria-live="polite"`. Rule: no full-screen spinner gates (`CLAUDE.md`); `/org` resolver still uses a `Loader2` spinner.

**Empty states** — inline card: icon tile (`w-16 h-16 bg-teal-50 rounded-2xl`) + `h3` + hint + optional action (`clinic/patients/page.tsx` 278–297, "No patients match your filters" vs "No patients yet", "Clear filters"); `/org` and nursery layouts use the same shape with a CTA.

**Error states** — inline `<p className="text-sm text-red-600">` or a `Card` with copy ("We couldn't load this organisation's setup."); `isError` from queries; no route-level `error.tsx`.

**Toasts** — `useToast()`/`toast` from `@upllyft/ui` (Radix toast, `TOAST_LIMIT = 1`, `packages/ui/src/hooks/use-toast.ts`); call shape `toast({ title, description?, variant?: 'destructive' })`; mounted once via `src/app/toast-provider.tsx`.

**Confirm dialogs** — Radix `AlertDialog` (32 usages) e.g. `src/app/admin/users/page.tsx`:
```tsx
<AlertDialog open={!!banTarget} onOpenChange={() => setBanTarget(null)}>
  <AlertDialogContent>
    <AlertDialogHeader><AlertDialogTitle>Ban User</AlertDialogTitle>
      <AlertDialogDescription>Are you sure you want to ban <strong>{banTarget?.name || banTarget?.email}</strong>? …</AlertDialogDescription></AlertDialogHeader>
    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction onClick={handleBan} className="bg-red-600 hover:bg-red-700">{ban.isPending ? 'Banning...' : 'Ban User'}</AlertDialogAction></AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```
Forms/detail in `Dialog` (`DialogContent/DialogTitle`); 3 stray `window.confirm` calls remain.

**Tables / lists / pagination / filters** — `/admin` uses `Table, TableHeader, TableBody, TableRow, TableHead, TableCell` from `@upllyft/ui`; `/clinic/patients` uses a raw `<table className="w-full">` inside `bg-white rounded-2xl border`. Pagination is hand-rolled: "Showing a–b of total", prev/next `ChevronLeft/Right` buttons, up to 5 numbered buttons, `disabled` at bounds (`clinic/patients/page.tsx` 449–490). Filters: debounced search input (300 ms, resets page to 1), toggleable status chips, therapist `<select>`, "clear filters" link, active-filter pills with `X`. Lists of cards are `React.memo` (`CLAUDE.md`).

**Responsive / mobile nav** — AppHeader: `hidden md:flex` desktop nav, `md:hidden` hamburger + dropdown panel. Org layout: `hidden md:flex` sidebar + `md:hidden` header and horizontal pill nav. Admin layout: fixed `w-60` sidebar with `ml-60` main and **no mobile breakpoint** (desktop-only — observed in `admin/layout.tsx`). Clinic `AdminSidebar`: `w-60 sticky`, no mobile handling.

**Accessibility** — counts across `src`: `aria-label` 56, `aria-hidden` 10, `aria-pressed` 7, `aria-checked` 6, `aria-selected` 5, `aria-live` 4, `aria-labelledby` 4, `aria-busy` 4, `aria-expanded` 2, `aria-controls` 2, `aria-modal` 1, `aria-disabled` 1; roles `tablist/tab/tabpanel`, `switch`, `status`, `radiogroup/radio`, `img`. Wizard steps use `<ol aria-label="Setup steps">` + `aria-current="step"` (`org/[slug]/setup/page.tsx`). Radix primitives supply focus trapping in dialogs; `sr-only` used for file inputs. No skip-link or focus-management utility found **(inferred)**.

**i18n** — none (`grep -rliE "i18n|next-intl|useTranslation"` empty); `<html lang="en">`; copy is British English ("organisation") in newer code, American in older ("Organization").

**Analytics** — none (`gtag|posthog|mixpanel|@vercel/analytics|plausible|amplitude` not found).

**Feature flags** — single build-time flag, `src/booking/lib/booking-availability.tsx`:
```tsx
export const BOOKING_ENABLED = process.env.NEXT_PUBLIC_BOOKING_ENABLED === 'true';
export function BookingComingSoon({ className = '', compact = false }) { /* role="status", disabled aria-disabled button with "Coming soon" pill */ }
```
Server-driven toggles also exist: `GET /admin/onboarding/settings` → `{ parentOnboardingEnabled, therapistOnboardingEnabled }`.

**Heavy widgets** via `next/dynamic` `ssr:false`: Mira FAB/panel (`providers.tsx`), screening charts (`app/screening/page.tsx`, `screening/components/progress-line-chart.tsx`).

**Images** — always `@/components/app-image` (wraps `next/image` with host allowlist); `/logo.png`, `/Mira.png` in `public/`.

---

## 10. Organisation onboarding journey (web)

Commit `b98dd4c112c08215382a5fe45def21a832e25294` "feat(orgs): organisation onboarding journey (web)" (2026-12-17, PR #87, paired with API commit `41fc824`). Files changed: `apps/web-main/src/app/admin/organizations/page.tsx` (+308), `src/app/invitations/page.tsx`, `src/app/org/[slug]/layout.tsx` (+11, setup bypass), **`src/app/org/[slug]/setup/page.tsx` (new, 418 l)**, `src/components/org/org-protect.tsx`, `src/hooks/use-admin.ts`, `src/lib/api/admin.ts`, `src/lib/api/organizations.ts`, API `organizations.service.ts`.

**Lifecycle** — `OrgStatus = 'INVITED' | 'SETTING_UP' | 'IN_REVIEW' | 'ACTIVE' | 'SUSPENDED'` (`lib/api/organizations.ts` 29 and `lib/api/admin.ts` 128). Review actions `OrgReviewAction = 'ACTIVATE' | 'SEND_BACK' | 'SUSPEND' | 'REACTIVATE'`.

**Step flow end-to-end**
1. **Platform admin creates the org** — `/admin/organizations` "Create Organization" dialog: `name*`, `kind` (`OrgKind` select, default `CLINIC_GROUP`), `adminEmail*`, `adminName`, `description` → `createOrganization()` → `POST` creates org at `INVITED` and emails the admin an invitation (`lib/api/admin.ts` 366–377). Alternative combined action "Onboard nursery" (`useOnboardNursery`: name, type `NURSERY|SCHOOL`, licensed-by authority, emirate, licence no., admin email) creates org + first facility + admin.
2. **Founding admin accepts** — email → `/accept-invitation?token=…` → verify → login/register with that email (`?next=/invitations`) → `/invitations` → `acceptInvitation(token)` returns `{ nextPath }` → `router.push('/org/<slug>/setup')` (`organizations.ts` 650–654 comment: "a founding admin → setup"). Org moves to `SETTING_UP` **(inferred from status order; API-side)**.
3. **`OrgProtect` enforcement** — any ACTIVE member of an org whose `organization.status !== 'ACTIVE'` is redirected to `/org/<slug>/setup` from every other workspace route; the layout renders setup without the sidebar.
4. **Wizard** (`STEPS = ['Profile', 'Contact & location', 'Team', 'Review & submit']`, clickable pill stepper with `aria-current="step"`; data loaded via `useQuery(orgKeys.setup(slug), getOrgSetup)` and mirrored into a local `Draft`):
   - **Step 0 Profile** — `LogoField` (file input → `uploadOrgAsset(slug,'logo',file)` then `updateOrgSettings(slug,{logo:url})`), `description*` (Textarea), `website`. Continue → `saveAndGo(['description','website'], 1)` → `PATCH /organizations/:slug/setup`.
   - **Step 1 Contact & location** — `region*` (select from `COUNTRIES = ['India','UAE','Saudi Arabia']`), `city*`, `address`, `contactEmail`, `contactPhone` ("An email or a phone number is required"), `registrationNumber`. Continue → PATCH those six fields.
   - **Step 2 Team** — shows `team.memberCount` / `team.pendingInvites`; `InviteForm` (email, name → `inviteOrgMember(slug,{email,name,role:'MEMBER'})`, invalidates `orgKeys.setup`); collapsible `<details>` with `<TherapistImport apiBase="/organizations/<slug>/onboarding">` (template download xlsx/csv, dry-run then real import). Optional; Continue has no save.
   - **Step 3 Review & submit** — `<dl>` summary (About, Website, Location, Address, Contact, Registration no., Team); amber "Still needed: …" from server-computed `setup.missing[]`; "Submit for review" disabled while `missing.length > 0` → `POST /organizations/:slug/setup/submit` → status `IN_REVIEW`; invalidates `myOrganizationsKey(user.id)` so `OrgProtect` sees the new status; toast "Submitted for review".
   - `reviewNote` (from a SEND_BACK) renders as an amber banner at the top when the admin returns to `SETTING_UP`.
5. **Status panels** (`StatusPanel`): `IN_REVIEW` → blue badge "Thanks — your setup is with the Upllyft team"; `SUSPENDED` → red badge + note; `INVITED` → yellow "Waiting for the organisation's admin…"; `ACTIVE` → green + link to `/org/<slug>/hub`.
6. **Platform review** — `/admin/organizations`: status filter tabs with counts (`STATUS_ORDER = ['IN_REVIEW','SETTING_UP','INVITED','ACTIVE','SUSPENDED']`), Admin column (admin or pending invite), review dialog showing what was submitted + per-status actions Review/Activate, Send back (note), Resend invite, Suspend, Reactivate → `reviewOrganization(id, {action, note})`, `resendOrganizationInvite(id)`.
7. **After activation** — ORGANIZATION-role users landing on `/` are routed to `/org/<slug>/hub` (`src/app/page.tsx`), whose checklist (Settings, Members, Clients, Communities, Events) continues onboarding inside the workspace.

**Data model consumed** (`OrgSetup`, `lib/api/organizations.ts` 45–67):
```ts
export interface OrgSetup {
  id: string; name: string; slug: string; kind: string; status: OrgStatus;
  reviewNote: string | null; setupSubmittedAt: string | null;
  profile: { description: string | null; logo: string | null; website: string | null };
  contact: { region: string | null; city: string | null; address: string | null; contactEmail: string | null; contactPhone: string | null; registrationNumber: string | null };
  team: { memberCount: number; pendingInvites: number };
  /** Human-readable fields still needed before submitting. */
  missing: string[];
}
export type OrgSetupUpdate = Partial<OrgSetup['profile'] & OrgSetup['contact']>;
```
API functions: `getOrgSetup(slug)` → `GET /organizations/:slug/setup`; `updateOrgSetup(slug, payload)` → `PATCH …/setup` (strips `logo`); `submitOrgSetup(slug)` → `POST …/setup/submit`; `uploadOrgAsset(slug,'logo'|'banner',file)` → multipart `POST …/asset`; `inviteOrgMember`; `importTherapists(base, file, dryRun)` / `downloadTherapistTemplate(base, 'xlsx'|'csv')` (`lib/api/onboarding.ts`).

**Why it matters for a B2B sibling app**: this is the only admin-invites → founding-admin accepts → self-serve wizard → platform review → activate loop in the codebase. Its building blocks (status enum, `OrgProtect` redirect-to-setup, `orgKeys.setup` cache write-through, server-computed `missing[]`, no-sidebar setup layout, `SignOutButton` on headerless screens, `orgThemeVars` branding) are all reusable as-is.

---

## Appendix — what a sibling `apps/web-b2b` must replicate (checklist, all cited above)

1. `package.json` deps pinned as in §1 (Next `16.1.6`, React `19.2.3`, TanStack `^5.90.20`, `@upllyft/{ui,api-client,types}: workspace:*`); scripts `dev --port <new>`, `build`, `start`, `lint`, `type-check`, `clean`.
2. `next.config.ts`: `transpilePackages` for the three workspace packages; `/api/:path*` rewrite to `NEXT_PUBLIC_API_URL`; `/api/auth/google` redirect; same `securityHeaders`; images allowlist; `optimizePackageImports`.
3. `globals.css` must `@import "../../../../packages/ui/src/styles.css"` and `@source` the ui package for Tailwind v4.
4. `src/proxy.ts` edge cookie gate on `upllyft_access_token`/`upllyft_refresh_token` with `?next=`.
5. Async root layout: `cookies()` → `fetchServerUser(token)` promise → `<Providers serverUser>`; `Providers` = QueryClient (2 min/30 min/no focus refetch/retry 1) → `NavigationProvider(Link, router.push)` → `AuthProvider baseURL="/api"`; `<Toaster/>` once.
6. Role guard in the section layout (`useRequireAuth` + `['ADMIN','SUPERADMIN']`-style checks, redirect in `useEffect`, skeleton while resolving); org scope via `GET /organizations/my` + slug in URL.
7. Query-key factory per section, `placeholderData: keepPreviousData` on lists, `invalidateQueries` on mutations, `toast({variant:'destructive'})` with `err?.response?.data?.message`.
8. Add every new `NEXT_PUBLIC_*` to `turbo.json` `globalEnv`; add a `vercel.json` with `pnpm turbo build --filter=@upllyft/<name>`.
9. Register the new prefix/URL in `packages/api-client/src/nav-config.ts` (`APP_URLS`, `AppName`) if the shared `AppHeader` must know about it; otherwise own the chrome (sidebar + `SignOutButton`) like `/admin` and `/org`.
