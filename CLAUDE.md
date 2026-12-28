# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## Project overview

**Upllyft for Organisations** is the B2B web app for organisations on the Upllyft platform (clinic groups, nursery groups, school groups, NGOs). It is a **frontend-only sibling** of the platform monorepo `pocProjectWorkspace/upllyft`: it talks to that repo's NestJS API, shares its Postgres database and its JWT login, and stores nothing of its own. The architecture and design follow the platform repo on purpose; `docs/architecture/` records how and why.

Toolchain is pinned: Node `20.11.0` (`.nvmrc`), `pnpm@10.23.0` (root `package.json`), Turbo `^2.8.3`.

## Monorepo layout

```
apps/
└── web/            @upllyft-b2b/web — Next.js 16 App Router, React 19, Tailwind v4     port 3010
packages/
├── ui/             @upllyft-b2b/ui — shared React components + styles.css (tokens)
├── api-client/     @upllyft-b2b/api-client — axios client, token refresh, AuthProvider, NavigationProvider
├── types/          @upllyft-b2b/types — API payload types, facility capability map, role helpers
└── config/         @upllyft-b2b/config — shared tsconfig bases
docs/architecture/  source map of the platform repo, carry-over table, plan, decisions, API contract, summary
```

Shared packages export raw `.ts` from `src/index.ts` with no build step; the app lists them in `transpilePackages` (`apps/web/next.config.ts`) and `globals.css` `@source`s `packages/ui/src` so Tailwind sees their classes.

## Commands

```bash
pnpm install
pnpm dev                                  # next dev on :3010 (needs the platform API on :3001)
pnpm build | lint | type-check | test | format | format:check
pnpm --filter @upllyft-b2b/web test:watch # vitest watch
```

Checks that must stay green: `type-check`, `test`, `format:check` (blocking in CI). `lint` and `build` run in CI as non-blocking for now; keep them clean anyway.

### Environment

Copy `apps/web/.env.example` to `apps/web/.env.local`. Variables: `NEXT_PUBLIC_API_URL` (platform API origin, default `http://localhost:3001`), `NEXT_PUBLIC_APP_URL` (this app), `NEXT_PUBLIC_APP_MAIN_URL` (the parent-facing hub, for "Back to Upllyft"), optional `NEXT_PUBLIC_API_DIRECT`, `API_INTERNAL_URL`, `SERVER_AUTH_TIMEOUT_MS`. **Every new `NEXT_PUBLIC_*` must be added to `turbo.json` `globalEnv`** or Turbo caches stale builds.

### CI (`.github/workflows/ci.yml`)

Runs on PRs to `main` and pushes to `main`: install → type-check → test → format check (blocking) → lint, build (`continue-on-error`).

## Backend: there isn't one here

- All data comes from the platform API over `/api/*`, which `next.config.ts` rewrites to `NEXT_PUBLIC_API_URL`. `/api/auth/google` is a **redirect**, not a rewrite, so the OAuth session cookie lands on the API origin.
- The endpoints this app consumes are listed in `docs/architecture/api-contract.md`. New B2B endpoints are built in the platform repo first; add the call here afterwards.
- Error envelope from the API: `{ statusCode, timestamp, path, method, message }`; `message` may be an array (validation). Always surface it with `getApiErrorMessage(err)` from `@upllyft-b2b/api-client`.
- Auth is bearer JWT. Tokens live in cookies `upllyft_access_token` / `upllyft_refresh_token` **and** localStorage (`packages/api-client/src/client.ts`); the axios interceptor queues a refresh on 401. The API never sets these cookies; the client does.
- The platform API lets `SUPERADMIN` through every `ADMIN` check. **Front-end role checks must accept both**: use `isPlatformAdmin(role)` from `@upllyft-b2b/types`, never compare to `'ADMIN'` alone.

## Frontend architecture

- **Root layout is async**: it reads the access cookie and starts `/auth/me` on the server (`src/lib/server-user.ts`), passing the **promise** to `AuthProvider`. Every route is therefore dynamic. A `null` result falls back to the client flow.
- **Providers** (`src/app/providers.tsx`): `QueryClientProvider` (staleTime 2 min, gcTime 30 min, no refetch on focus, retry 1) → `NavigationProvider` → `AuthProvider baseURL="/api"`. `<Toaster/>` is mounted once in the root layout.
- **Edge gate** (`src/proxy.ts`): visitors with neither auth cookie are redirected to `/login?next=` for `/`, `/org`, `/admin`, `/invitations`. Token validity is not checked there.
- **Org workspace** lives under `/org/[slug]`. `OrgProtect` (`src/components/org/org-protect.tsx`) requires an ACTIVE membership from `GET /organizations/my` (platform admins pass) and sends members of a not-yet-ACTIVE org to `/org/[slug]/setup`. The layout owns its chrome (sidebar + mobile pill nav) and tints it with the org's colours via CSS variables from `org-theme.ts`.
- **Admin console** lives under `/admin`, platform staff only, own fixed sidebar.
- **Clinic workspace** lives under `/org/[slug]/clinic/[facilityId]` for CLINIC facilities: the platform's `/clinic` section ported screen for screen, with its own sidebar (`src/components/clinic/clinic-nav.ts`), gated by `useClinicAccess`. Every clinic API call passes `?facilityId=` (`clinicKeys` in `src/lib/api/clinic-patients.ts`, `therapistKeys` in `src/lib/api/clinic-therapists.ts`); the platform honours it from PRs #94 and #95. Sections not yet ported show as "Soon".
- **Data fetching goes through TanStack Query**, never `useEffect` + `useState`. API functions are plain axios calls in `src/lib/api/<domain>.ts` with a query-key factory (`orgKeys`, `facilityKeys`, `adminKeys`, `invitationKeys`, `myOrganizationsKey`); hooks in `src/hooks/use-<domain>.ts`. Mutations invalidate the keys they affect.
- **Forms use React Hook Form + Zod** (`src/lib/validation/*.ts`). Optional text fields are held as `''` in form state and stripped with `compact()` before sending. Use `Field` + the shared `Input`/`Textarea`/`NativeSelect`; errors render under the field as `text-xs text-red-500`.
- **Every data screen has three states**: `loading.tsx` or a content-shaped skeleton from `src/components/skeletons.tsx`, an `EmptyState`, and an `ErrorState` with retry. Route `error.tsx` files exist at the root, `/org/[slug]` and `/admin`. No full-screen spinners.
- **Lists** use `DataTable` (client-side paging, parent's Previous / Page x of y / Next footer) + `FilterBar`. Confirmations use `ConfirmDialog`, never `window.confirm`.
- **Navigation** is `next/link`; the only hard `<a href>` links go cross-origin (`APP_URLS.main`).
- There is no org-wide roster endpoint: the Overview and Children pages fan out one roster query per facility (`useQueries`).

## Design system

- Tokens are in `apps/web/src/app/globals.css` (`@theme inline`: teal/pink/rose scales, `--font-sans`) and `packages/ui/src/styles.css`. They are byte-identical to the platform's except that Inter is actually loaded here via `next/font/google` (decisions D-014).
- Recipes: cards `bg-white rounded-2xl border border-gray-100 shadow-sm`; controls `rounded-xl`; nav items `rounded-xl` with active `bg-teal-50 text-teal-700` (org shell uses `var(--org-primary-soft)` / `var(--org-primary)`); primary button is the teal-500→600 gradient; focus ring `focus-visible:ring-2 focus-visible:ring-teal-500`.
- `@upllyft-b2b/ui` API differs from shadcn: `Button` variants `primary | secondary | outline | ghost` (no destructive; pass `className="bg-red-600 hover:bg-red-700 bg-none"`), `Badge` takes `color` not `variant`, `Card` is a plain div, `Avatar` takes `src name size`. Read the source before guessing props.
- Icons are `lucide-react`, `w-4 h-4` inline and `w-5 h-5` in nav, always `aria-hidden="true"`.
- No dark mode (same as the platform).

## Roles and access (client side)

`src/lib/access.ts`: `canAccessOrg` (platform admin or ACTIVE membership), `canManageOrg` (platform admin or org `ADMIN`), `isFacilityAdminRole` (`OWNER | ADMIN`). Facility _behaviour_ comes from `FACILITY_CAPABILITIES[facility.type]` in `@upllyft-b2b/types` (mirrored from the platform; a nursery can never diagnose). The API enforces everything server-side; these only decide what to render.

## Gotchas

- `pnpm` auto-switches to the pinned 10.23.0 via `packageManager`; Node 20 is not enforced locally, so keep code Node-20 compatible.
- The React Compiler lint warns "Compilation Skipped: Use of incompatible library" on files that call React Hook Form's `watch()`. That is informational. It **errors** on `setState` inside `useEffect` and on components defined inside render: derive values or key a child component instead.
- Zod `preprocess` breaks `zodResolver` input typing; keep schema input and output the same shape and clean values at submit.
- Therapist ids: directory/detail/schedule/licence routes take the **TherapistProfile id**; the `/admin/clinic/therapists/:id/*` management routes (availability, session types, pricing) take the **User id** (`TherapistDetail.userId`). The platform's own Edit Schedule dialog got this wrong.
- The clinic patient detail returns **403** for a walk-in until the guardian claims the child and grants consent; the detail page shows that as "This record is locked", not as an error.
- Site creation via `POST /facilities` is NURSERY | SCHOOL only; the API onboards clinics through its legacy path. The facility dialog disables the CLINIC option and says so.
- Staff are **added**, never created: `POST /facilities/:id/members` needs an existing Upllyft account.
- Adding a child to a roster records attendance only; consent is the guardian's, granted through the claim email. The roster shows the record as locked until then.
- Cookie scoping for shared login is the platform's: `.safehaven-upllyft.com` / `.upllyft.com` in `packages/api-client/src/client.ts`. The production host of this app must sit under one of those for sign-in to be shared with the hub.
- `docs/` is excluded from Prettier so the verbatim source maps stay as written.

## Reference docs

- `docs/architecture/01-source-architecture.md` + `source-maps/` — what the platform repo does and where
- `docs/architecture/02-carry-over.md` — reuse / adapt / pattern / leave-behind table
- `docs/architecture/03-b2b-architecture-and-plan.md` — target architecture and work breakdown
- `docs/architecture/api-contract.md` — every endpoint this app calls
- `docs/architecture/decisions.md` — every decision and assumption, with reasons
- `docs/architecture/04-summary.md` — what was built, parity differences, manual steps
