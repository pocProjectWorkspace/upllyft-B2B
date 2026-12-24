# 01 — Source architecture: `upllyft` (the parent)

Read-only map of `https://github.com/pocProjectWorkspace/upllyft` at `main` / `9eda9ea` (2026-12-18), cloned at `../upllyft-parent`. See `decisions.md` D-001 for why this repo, not `upllyft-parent`, is the source.

This file is the synthesis. The four detailed maps, with a file path cited for every claim and configs quoted verbatim, are in `source-maps/`:

| Map | Covers |
|---|---|
| `source-maps/A-backend-and-data.md` | `apps/api` (NestJS), auth, Prisma schema, org onboarding endpoints, tests, deployment |
| `source-maps/B-web-architecture.md` | `apps/web-main`, `packages/api-client`, `packages/types`, routing, providers, auth flow, data fetching, screen inventory |
| `source-maps/C-design-system.md` | Tokens, `packages/ui`, shells, UX states, icons/assets/fonts, accessibility, token + recipe sheets |
| `source-maps/D-tooling-ci-deploy.md` | `packages/config`, lint/TS, env handling, CI, Vercel/Railway/Fargate, landing, mobile, retired apps, git conventions |

Paths below are relative to `../upllyft-parent`. "(inferred)" marks anything not read directly.

---

## 1. Stack and versions

| Layer | Choice | Version (lockfile-resolved) | Source |
|---|---|---|---|
| Runtime | Node | `20.11.0` | `.nvmrc` |
| Package manager | pnpm | `10.23.0` | root `package.json` `packageManager` |
| Monorepo | Turborepo | `2.8.3` | root `package.json`, `turbo.json` |
| Web framework | Next.js App Router | `16.1.6` | `apps/web-main/package.json` |
| UI runtime | React / React DOM | `19.2.3` | same |
| Styling | Tailwind CSS v4 via `@tailwindcss/postcss` | `4.1.18` | `apps/web-main/postcss.config.mjs`, `src/app/globals.css` |
| Headless UI | Radix UI primitives | `^1.x`/`^2.x` per package | `packages/ui/package.json` |
| Server state | TanStack Query | `^5.90.20` | `apps/web-main/package.json` |
| Forms | React Hook Form + Zod declared; **not used in web-main** (controlled `useState`) | `^7.71.1` / `^3.25.76` | `packages/ui/src/components/form.tsx`; grep of `apps/web-main/src` |
| Icons | lucide-react | `^0.563.0` | `packages/ui/package.json` |
| HTTP | axios | `^1.7.0` | `packages/api-client/package.json` |
| Language | TypeScript | `5.9.3` | lockfile; specs `^5` |
| Lint | ESLint 9 flat config, `eslint-config-next` 16.1.6 | `9.39.2` | `apps/web-main/eslint.config.mjs` |
| Format | Prettier **only in `apps/api`** (`singleQuote`, `trailingComma: all`) | `3.9.5` | `apps/api/.prettierrc` |
| Backend | NestJS 11 on **Express**, Prisma 6, Socket.IO 4 | `^11.1.6`, `^6.18.0`, `^4.8.1` | `apps/api/package.json` |
| Database | PostgreSQL + pgvector (Supabase), Redis optional | — | `apps/api/prisma/schema.prisma`, `src/common/redis/` |
| Mobile | Expo 54 / RN 0.81, expo-router | `54.0.33` / `0.81.5` | `apps/mobile/package.json` |

No husky, lint-staged, commitlint or `.editorconfig`. No env-schema validation anywhere (D §5).

## 2. Repo layout and ownership

```
apps/
  api/            NestJS API, ~85 feature modules, Prisma schema (6,075 lines, 174 models, 134 enums)   :3001
  web-main/       THE HUB: dashboard, feed, profile, /admin console and every product section            :3000
  landing/        Isolated marketing site (R3F/three, own tokens, shares no workspace package)           :3008
  mobile/         Expo app, own axios client, hand-duplicated types; no shared ui/tokens
  web-admin|web-booking|web-cases|web-community|web-resources|web-screening/
                  RETIRED (merged into web-main, Sept 2026) but still workspace members; ~65k LOC in CI
packages/
  ui/             @upllyft/ui — 40 components + 3 layouts + 4 hooks + styles.css; raw TS, no build
  api-client/     @upllyft/api-client — axios client, token refresh queue, AuthProvider, NavigationProvider, APP_URLS
  types/          @upllyft/types — 13 type files (user, child, facility, organization, api, …)
  config/         @upllyft/config — 5 files, no exports map; only types/api-client use its tsconfig.base
```
Sources: `pnpm-workspace.yaml`, `CLAUDE.md` "Monorepo Layout", `find . -name package.json`, D §1, §9.

Shared packages export raw `.ts` (`"exports": {".": "./src/index.ts"}`) and every Next app lists them in `transpilePackages` (`apps/web-main/next.config.ts`). The API cannot import `@upllyft/types`; shared contracts are mirrored and parity-checked by scripts in `apps/api/scripts/*.mjs` (A §8).

## 3. Layering and module boundaries (web)

Inside `apps/web-main/src` (B §2, §5):
- `app/<prefix>/…` — routes. Each product section has a nested `layout.tsx` and per-page `*Shell` client auth guards.
- `<prefix>/{components,hooks,lib}` — section namespaces (`community/`, `screening/`, `booking/`, `resources/`, `cases/`, `clinic/`); imports use `@/<prefix>/...`.
- `components/` — cross-section composites: `app-frame.tsx`, `app-image.tsx`, `skeletons.tsx`, `sign-out-button.tsx`, `org/{org-protect.tsx,org-theme.ts,bulk-invite-modal.tsx}`, `mira/`, `dashboard/`, …
- `lib/api/*.ts` — plain axios functions per domain (`organizations.ts`, `admin.ts`, `onboarding.ts`, …) plus query-key factories (`orgKeys`).
- `lib/server-user.ts`, `lib/safe-next.ts` — server-side `/auth/me` prefetch and `?next=` sanitising.
- `hooks/` — TanStack wrappers (`use-admin.ts`).

UI primitives live in `packages/ui`; HTTP plumbing and auth context in `packages/api-client`; types in `packages/types`. Domain logic is in the API; the web layer is presentation + fetching.

## 4. Routing and navigation

- App Router, every route **dynamic** because the async root layout reads cookies (`src/app/layout.tsx`, B §2).
- `src/proxy.ts` edge-redirects cookie-less visitors to `/login?next=` for protected prefixes (`/org` and `/admin` are not listed; they rely on client guards) (B §4).
- `components/app-frame.tsx` renders the shared `AppHeader` and hides it under `NO_HEADER_PREFIXES` (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/callback`, `/onboarding`, `/admin`, `/org`), which own their chrome (B §8, C §4).
- Same-app navigation is a client transition via `next/link` or `NavigationProvider`/`toLocalHref` from `@upllyft/api-client` (`CLAUDE.md`).
- `APP_URLS` / `getNavItems` in `packages/api-client/src/nav-config.ts` are `${NEXT_PUBLIC_APP_MAIN_URL}<prefix>`.

Section shells (B §8):

| Section | Pattern |
|---|---|
| `/admin` | fixed left sidebar `w-60` + content `max-w-7xl`, own chrome, no mobile variant |
| `/org/[slug]` | desktop fixed sidebar `w-64` (org-coloured via CSS vars) + mobile header + pill nav; content `max-w-6xl`; `/setup` is sidebar-less centred `max-w-3xl` stepper |
| `/clinic` | shared `AppHeader` + sticky `AdminSidebar` `w-60` + `p-6` |
| product sections | `AppHeader` + `max-w-7xl mx-auto px-4 sm:px-6 py-8` via `*Shell` |
| auth pages | centred card / split marketing panel |
| `/onboarding` | full-screen 6-step stepper |

## 5. State management and data fetching

- Providers (`src/app/providers.tsx`, B §3): `QueryClientProvider` (`staleTime` 2 min, `gcTime` 30 min, `refetchOnWindowFocus: false`, `retry: 1`) → `NavigationProvider(Link, router.push)` → `AuthProvider baseURL="/api" serverUser={promise}` → section providers; `<Toaster/>` once. No theme provider. **No `error.tsx` or `not-found.tsx` anywhere.**
- Lists: `useQuery` with `placeholderData: keepPreviousData`; polls `refetchInterval`; tabs `enabled`. Mutations `invalidateQueries`. Errors → `toast({ title: err?.response?.data?.message, variant: 'destructive' })` (B §5).
- Pagination envelope used by clinic/admin lists: `{ data: T[], meta: { total, page, limit, totalPages } }`; the flat `PaginatedResponse` in `packages/types/src/api.ts` is effectively unused (B §5, §7).
- Loading: `loading.tsx` → `PageSkeleton` + content-shaped skeletons in `components/skeletons.tsx` with `aria-busy aria-live`; rule "no full-screen spinner gates" (C §5).
- Older org pages still use `useEffect` + `useState` fetches (`/org/[slug]/members`) — a known inconsistency (B §8).

## 6. API contract, auth and roles

- Base: `/api/*` rewritten by `next.config.ts` to `NEXT_PUBLIC_API_URL` (default `http://localhost:3001`); `/api/auth/google` is a redirect (B §1). API global prefix `api`, `/health` at root, Swagger `/api/docs` (A §3).
- Error envelope: `{ statusCode, timestamp, path, method, message }` (`apps/api/src/common/filters/all-exceptions.filter.ts`).
- Auth: bearer JWT; API never sets cookies. Frontend stores `upllyft_access_token` / `upllyft_refresh_token` in cookies **and** localStorage; axios interceptor queues a refresh on 401 (`packages/api-client/src/client.ts`). Access 15 min, refresh 7 d, refresh not rotated (A §4). Cookies scoped to `.safehaven-upllyft.com` in prod (`CLAUDE.md`).
- JWT payload `{ sub, email, role, verificationStatus, clinicId?, organizationId? }`; tenant claims resolved from the oldest ACTIVE `FacilityMember` (A §4).
- Platform `Role`: `USER, THERAPIST, EDUCATOR, ORGANIZATION, ADMIN, SUPERADMIN, MODERATOR, BILLING`. `RolesGuard` lets SUPERADMIN bypass everything; front-ends must accept `ADMIN` and `SUPERADMIN` (`CLAUDE.md`). `ORGANIZATION` is referenced by zero authorisation logic (`docs/tenancy-and-multi-setting-model.md` §8.2).
- Auth is opt-in per controller; no `@Public()` decorator (A §4).
- Org-level authority: `OrganizationMember.role ∈ {ADMIN, MEMBER}` (legacy community tenant) and `FacilityMember.role ∈ {OWNER, ADMIN, CLINICAL_LEAD, THERAPIST, INCLUSION_LEAD, KEYWORKER, RECEPTION, BILLING}` (new tenancy). Three overlapping admin surfaces coexist: `/organizations/:slug/*`, `/admin/clinic`, `/facilities/*` (A §7).
- Org endpoints the B2B app will consume are tabulated in A §7 (organisations, facilities, rooms, members, roster).

## 7. Data model

`apps/api/prisma/schema.prisma` (6,075 lines; 174 models; 134 enums). The B2B-relevant spine (A §6, tenancy doc §2–4):

```
Organization (account; kind OrgKind; status INVITED→SETTING_UP→IN_REVIEW→ACTIVE|SUSPENDED)
  ├─ OrganizationMember (ADMIN|MEMBER; legacy)      ├─ OrganizationInvitation (token, 14 d)
  └─ Facility (type CLINIC|NURSERY|SCHOOL; licence; complianceStatus)
       ├─ FacilityMember (8 FacilityRoles; MemberStatus)   ├─ Room (cohort/roster)
       └─ ChildAffiliation (type PATIENT|ENROLLED; status; dataScope ceiling) ──► Child ◄── Guardian, ChildConsent, ChildClaim
```
Capabilities are a map keyed by `FacilityType` (`apps/api/src/common/facility-capabilities.ts` ↔ `packages/types/src/facility.ts`, parity-checked). Legacy `Clinic` (`adminId @unique`) and `Child.clinicId` still coexist during the additive migration (tenancy doc §7). No org-level subscription/seat billing exists; Stripe is per-user/per-therapist (A §8).

Migrations: `prisma migrate dev` is broken (pgvector shadow DB, history gap); fresh DBs use `db push`, shared DBs use hand-written migration folders + `migrate deploy` (`CLAUDE.md`).

## 8. Cross-cutting concerns

| Concern | Parent approach | Source |
|---|---|---|
| Config/env | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_MAIN_URL`, `NEXT_PUBLIC_API_DIRECT`, `NEXT_PUBLIC_BOOKING_ENABLED`, `API_INTERNAL_URL`, `SERVER_AUTH_TIMEOUT_MS` listed in `turbo.json` `globalEnv`; no `.env.example` for web apps; no validation | `turbo.json`, D §5 |
| i18n | none | B §9 |
| Logging | API: winston `LoggingInterceptor` + `x-correlation-id`; web: none | A §8 |
| Error boundaries | `react-error-boundary` in one page only; no `error.tsx` | B §3 |
| Analytics | none | B §9 |
| Feature flags | one build-time flag `NEXT_PUBLIC_BOOKING_ENABLED`; DB `PlatformSettings` toggles | `src/booking/lib/booking-availability.tsx`, A §8 |
| Security headers | `nosniff`, `DENY`, referrer, permissions policy on `/(.*)` | `next.config.ts` |
| Images | `components/app-image.tsx` + host allowlist | `next.config.ts`, `lib/image-hosts.ts` |

## 9. Testing, lint, CI/CD, deployment

- Tests exist only in `apps/api` (27 unit specs, 24 e2e specs against the real DB with namespaced fixtures). Web and packages: `type-check` is the check (A §9, `CLAUDE.md`).
- CI `.github/workflows/ci.yml` on PRs to `main`, `ubuntu-24.04`: `pnpm install --frozen-lockfile` → `prisma:generate` → **`pnpm type-check` (blocking)** → `lint`, `build` (`continue-on-error`). `NODE_OPTIONS=--max-old-space-size=6144`.
- Deploy: each web app is its own Vercel project with `vercel.json` `{"buildCommand": "cd ../.. && pnpm turbo build --filter=@upllyft/<app>", …}`; API on Railway (`apps/api/Dockerfile.txt`, `entrypoint.sh`); DB + storage on Supabase `eu-north-1`; Cloudflare DNS-only CNAMEs (D §6). Hostname pattern `*.safehaven-upllyft.com` (not reused).
- Git: strict Conventional Commits with domain scopes, `feat/`/`fix/` branches, PRs merged as merge commits, 453 commits (D §11).

## 10. Design tokens

Canonical source is `apps/web-main/src/app/globals.css` (`@import "tailwindcss"`, `@import "../../../../packages/ui/src/styles.css"`, `@source` of `packages/ui/src`, `@theme inline`). `packages/config/tailwind.config.js` is a dead v3 preset (C §1).

| Token | Value | Source |
|---|---|---|
| teal 50…900 | `#f0fdfa #ccfbf1 #99f6e4 #5eead4 #2dd4bf #14b8a6 #0d9488 #0f766e #115e59 #134e4a` | `globals.css` `@theme inline` |
| pink 50…900, rose 500/600 | pinned (see C §1) | same |
| body | bg `#f8fafb`, text `#171717` | `globals.css` |
| shell bg | `bg-gray-50/50` | admin/org/clinic layouts |
| font | `--font-sans: "Inter", system-ui, sans-serif`; **Inter never loaded in web-main** (renders system-ui) | `globals.css`, C §1 |
| radius | cards `rounded-2xl`; controls `rounded-xl`; menu items/tabs/nav `rounded-lg`; badges/avatars `rounded-full` | C §3, §10 |
| shadow | cards `shadow-sm` → hover `shadow-md -translate-y-0.5`; primary button `shadow-md hover:shadow-lg` | C §2 |
| primary gradient | `bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700` (buttons); `from-teal-400 to-teal-600` (avatars, icon tiles, hero) | `packages/ui/src/components/Button.tsx`, C §1 |
| focus ring | `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2` (Radix); Button and nav links have none | C §8 |
| breakpoints | Tailwind defaults; header collapses at `md` (768px) | C §7 |
| motion | `transition-colors duration-200`; `tailwindcss-animate` for enter/exit; framer-motion only in Mira | C §1 |
| dark mode | none; only `html[data-theme="onevoice"]` remap and per-org CSS vars (`components/org/org-theme.ts`, defaults `#14b8a6 / #0d9488 / #f59e0b`) | C §1 |

Full token sheet and component recipe sheet: C §10.

## 11. Component inventory

`packages/ui/src/index.ts` exports (C §2): `cn`; primitives `Button` (primary/secondary/outline/ghost; sm/md/lg), `Card` (plain div, `hover`), `Avatar` (src/name/size, initials + hashed gradient), `Badge` (`color` teal/green/yellow/red/blue/purple/gray), `Input` (label/error/search), `Label`, `Textarea`, `Separator`, `Skeleton`, `Progress`, `Checkbox`, `Switch`, `Slider`, `RadioGroup`; Radix wrappers `Dialog`, `AlertDialog`, `DropdownMenu`, `Select`, `Tabs`, `Toast`/`Toaster`/`useToast`, `Tooltip`, `Popover`, `ScrollArea`, `Sheet`, `Table`, `Alert`, `Form*` (RHF); composites `StatCard`, `ModuleCard`, `ProgressRing`, `PageSkeleton`, `NavLink`, `NotificationBell`, `SOSButton`, `CommandPalette`, `MiraNudge`, `TherapistCard`, `WorksheetCard`, `PostCard`; layouts `AppHeader`, `Sidebar` (w-60/w-16), `PageContainer` (`max-w-7xl mx-auto px-4 sm:px-6 py-6`); hooks `useToast`, `useDebounce`, `useIntersectionObserver`, `useCommandPalette`.

`@upllyft/ui` depends on `@upllyft/api-client` (for `AppHeader`/`NotificationBell`), hard-codes `/logo.png` and `/Mira.png`, and must be `@source`d by the consuming app's CSS.

## 12. UX patterns

- Admin shell recipe (C §4): `min-h-screen flex bg-gray-50/50`; sidebar `w-60 bg-white border-r border-gray-100 flex flex-col fixed inset-y-0 left-0 z-40`; nav item `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors`, active `bg-teal-50 text-teal-700`, idle `text-gray-600 hover:bg-gray-50 hover:text-gray-900`; main `flex-1 ml-60 > max-w-7xl mx-auto px-6 py-8`; page title `text-2xl font-bold text-gray-900` + `text-gray-500 mt-1`.
- Empty state (per page, no shared component): `bg-white rounded-2xl border border-gray-100 p-12 text-center` with a `w-16 h-16 bg-teal-50 rounded-2xl` icon tile.
- Confirm: `AlertDialog` with action `bg-red-600 hover:bg-red-700`; `window.confirm` still in 7 places.
- Field error: `mt-1 text-xs text-red-500` + `border-red-300`.
- Pagination: outline `sm` Previous/Next + "Page x of y" in `border-t border-gray-100 px-4 py-3`.
- Status badges: roles USER gray / THERAPIST teal / EDUCATOR blue / ORGANIZATION purple / ADMIN red / MODERATOR yellow; ACTIVE green / BANNED red / PENDING yellow.
- Toasts: Radix toast, limit 1, variants default/destructive/success (not sonner).
- Wizard: pill stepper with `aria-current="step"`, server-computed `missing[]`, status panels per lifecycle state (`/org/[slug]/setup`, B §10).

## 13. Assets and licences

- `apps/web-main/public/`: `logo.png` (54 KB, 59×32), `Mira.png` (34 KB), `favicon.ico` (4 KB), Next boilerplate SVGs. Duplicated at repo-root `public/`.
- Fonts: none loaded in web-main. Landing loads Playfair Display + DM Sans via `next/font` (Google Fonts, OFL). `docs/design-system.html` loads Inter 400–800 from Google Fonts (OFL).
- Icons: lucide-react (ISC licence).
- **No `LICENSE` file; all packages `private: true`.** All rights reserved by default (inferred). Brand assets (`logo.png`) are the organisation's own; reusing them in a sibling product of the same owner is assumed acceptable (D-011).

## 14. Divergences between docs and code worth knowing

- `CLAUDE.md` says forms use RHF + Zod; web-main uses controlled state (B §1).
- `CLAUDE.md` says gradient `teal-400 → teal-600`; buttons use `teal-500 → teal-600` (C §3).
- `packages/config` tailwind preset and eslint preset are unused; apps carry stock `create-next-app` configs (D §1).
- `docs/design-system.html` is a page mock-up, not a token spec; several values diverge from `packages/ui/src/styles.css` (C §9).
- `apps/api/Dockerfile.txt` vs documented `Dockerfile`; `entrypoint.sh` runs `db push` while `start:prod` runs `migrate deploy` (A §10).
