# 03 — Target architecture and build plan: `upllyft-B2B`

Product name: **Upllyft for Organisations**. Package scope `@upllyft-b2b/*`. Every section says `same as parent` or `differs because …`. Decision IDs refer to `decisions.md`.

---

## 1. Target architecture

### 1.1 Repo layout

```
upllyft-B2B/
├── .github/workflows/ci.yml        type-check blocking; lint + build non-blocking (same as parent)
├── .nvmrc  .editorconfig  .gitignore  .prettierrc  package.json  pnpm-workspace.yaml  turbo.json
├── AGENTS.md  CLAUDE.md  README.md
├── apps/
│   └── web/                        @upllyft-b2b/web — Next.js 16 App Router, port 3010
│       ├── next.config.ts  postcss.config.mjs  eslint.config.mjs  tsconfig.json  vercel.json  .env.example
│       ├── public/                 logo.png, favicon.ico
│       └── src/
│           ├── app/                routes (see §4)
│           ├── components/         shell, skeletons, empty/error states, org guard + theme
│           ├── hooks/              TanStack hooks per domain (use-organizations, use-facilities, …)
│           ├── lib/api/            axios functions + query-key factories per domain
│           ├── lib/                server-user.ts, safe-next.ts, access.ts (role/capability helpers)
│           └── proxy.ts            edge cookie gate
├── packages/
│   ├── ui/                         @upllyft-b2b/ui — copied primitives, Radix wrappers, layouts, styles.css
│   ├── api-client/                 @upllyft-b2b/api-client — axios client, token refresh, AuthProvider, NavigationProvider
│   ├── types/                      @upllyft-b2b/types — user, api, organization, facility, child, region
│   └── config/                     @upllyft-b2b/config — tsconfig.base.json, tsconfig.nextjs.json
└── docs/architecture/              these documents + source-maps/
```
`same as parent` in shape (Turborepo + pnpm, `apps/*` + `packages/*`, raw-TS shared packages consumed via `transpilePackages`). `differs because` there is one app and no `apps/api` (D-002), no mobile (D-006), and `packages/config` ships only the two tsconfigs that the parent actually uses (D §1).

### 1.2 Stack and pinned versions

`same as parent` (D-009): Node `20.11.0`, `pnpm@10.23.0`, `turbo ^2.8.3`, `next 16.1.6`, `react 19.2.3`, `@tanstack/react-query ^5.90.20`, `tailwindcss ^4` + `@tailwindcss/postcss ^4`, `tailwindcss-animate ^1.0.7`, `lucide-react ^0.563.0`, `axios ^1.7.0`, Radix packages at the parent's ranges, `clsx ^2.1.1`, `tailwind-merge ^3.4.0`, `class-variance-authority ^0.7.1`, `react-hook-form ^7.71.1`, `@hookform/resolvers ^3.10.0`, `zod ^3.25.76`, `date-fns ^4.1.0`, `typescript ^5`, `eslint ^9`, `eslint-config-next 16.1.6`.

Not carried: `framer-motion`, `recharts`, `react-markdown`, `react-error-boundary` (parent uses them for Mira, analytics charts, markdown posts and one page). Re-add with a reason when a screen needs them.

### 1.3 Module boundaries

`same as parent`: routes in `app/`, cross-cutting components in `components/`, per-domain `lib/api/<domain>.ts` + `hooks/use-<domain>.ts`, primitives only in `packages/ui`, HTTP/auth only in `packages/api-client`, types only in `packages/types`. `differs because` the B2B app is one product with a handful of domains, so it uses `lib/api/<domain>` + `hooks/` flat rather than the parent's `src/<section>/{components,hooks,lib}` namespaces that exist for the hub merge.

### 1.4 Routing

`same as parent` App Router conventions: async root layout reading cookies, `loading.tsx` per section, nested `layout.tsx` owning the shell, client guard component, `proxy.ts` edge redirect. `differs because` the B2B app adds `error.tsx` and `not-found.tsx` (parent has none; runbook asks for error boundaries, D-013) and the protected prefixes are `/org`, `/admin`, `/invitations`.

### 1.5 State and data

`same as parent`: TanStack Query with the parent's `QueryClient` defaults, query-key factory per domain, `placeholderData: keepPreviousData` on lists, `invalidateQueries` on mutations, Radix toast with `err?.response?.data?.message`. `differs because` **all** B2B pages use TanStack Query (parent's `/org/members` still uses `useEffect`), and forms use React Hook Form + Zod through the `Form*` wrappers that `@upllyft/ui` already ships, since the parent's own CLAUDE.md names that as the convention even though web-main never adopted it (D-015).

### 1.6 Auth and roles

`same as parent` (D-002, D-005): bearer JWT from the parent API, `upllyft_access_token`/`upllyft_refresh_token` cookies + localStorage, refresh queue, `AuthProvider baseURL="/api"` with the server-user promise, `useRequireAuth`. Platform `ADMIN`/`SUPERADMIN` always pass. Org access via `GET /organizations/my` membership (ACTIVE) exactly as `OrgProtect` does; facility-level gating via `FacilityMember.role` and `FACILITY_CAPABILITIES[facility.type]` from `GET /facilities`.

`differs because` `/register` is not offered: B2B users arrive by invitation (`/accept-invitation`, `/invitations`), so the login page links to "Ask your organisation admin for an invite" instead of sign-up.

### 1.7 Data model

No local data model (D-002). The app consumes these parent entities, typed in `packages/types`: `User`, `Organization` (+ `OrgKind`, `OrgStatus`), `OrganizationMember`, `OrganizationInvitation`, `OrgSetup`, `Facility` (+ `FacilityType`, `FacilityComplianceStatus`, `LicenseAuthority`, `Emirate`), `FacilityMember` (+ `FacilityRole`, `MemberStatus`), `Room`, `ChildAffiliation` (+ `AffiliationType`, `AffiliationStatus`, `DataScope`), roster rows. The consumed endpoints are listed in `api-contract.md`.

### 1.8 Environments

| Env | Web | API | Notes |
|---|---|---|---|
| local | `pnpm dev` on :3010 | parent API on :3001 (`NEXT_PUBLIC_API_URL`) | cookies shared across `localhost` ports, same as parent |
| preview | Vercel preview | staging API URL | `NEXT_PUBLIC_API_URL` set per Vercel env |
| production | Vercel project (manual step) | parent production API | host must sit under the same registrable domain as the hub for shared cookies (D-002) |

Env vars (all placeholders in `apps/web/.env.example`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_MAIN_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_DIRECT`, `API_INTERNAL_URL`, `SERVER_AUTH_TIMEOUT_MS`. All listed in `turbo.json` `globalEnv` (`same as parent`).

## 2. Design system

- **Where tokens live**: `packages/ui/src/styles.css` (utility classes) and `apps/web/src/app/globals.css` (`@import "tailwindcss"`, `@import` of the ui styles, `@plugin "tailwindcss-animate"`, `@source` of `packages/ui/src`, `@theme inline` teal/pink/rose scales, `--font-sans`, body colours). `same as parent` byte-for-byte for the token block. `differs because` the OneVoice remap, Mira keyframes and section-merged utilities are dropped, and Inter is actually loaded via `next/font/google` so `--font-sans` resolves (D-014).
- **Components**: copied once from `packages/ui` at parent `9eda9ea` (per the carry-over table), scope renamed. Sync is a manual diff against the parent commit recorded here; there is no shared package (D-008).
- **B2B-specific additions** (new, built from parent recipes): `PageHeader` (title + description + actions), `EmptyState` (the parent's repeated inline recipe, made a component), `DataTable` wrapper over the ui `Table` with pagination footer and `placeholderData` friendliness, `FilterBar` (search input + selects), `StatusBadge` maps for org/facility/member/affiliation statuses, `Stepper` (extracted from the setup wizard), `ConfirmDialog` over `AlertDialog` with the red action recipe, `ErrorState` for `error.tsx`.

## 3. Relationship to the parent

Shared backend, database and login (D-002). Hand-off points:
- Platform admins create organisations in the **parent** `/admin/organizations` (or in this app's `/admin/organisations`, which calls the same endpoints); the invite email's `/accept-invitation?token=` link should point at this app's host once `FRONTEND_URL`-style config in the parent API allows it (manual follow-up, listed in `04-summary.md`).
- "Back to Upllyft" in the B2B sidebar links to `NEXT_PUBLIC_APP_MAIN_URL` for staff who also use the hub.
- No data is written outside parent endpoints.

## 4. Initial screen list

| Route | Purpose | Layout pattern (parent analogue) | Access |
|---|---|---|---|
| `/login` | email/password sign-in, Google button, `?next=` | centred card (`/login`) | public |
| `/forgot-password`, `/reset-password` | password flows | centred card | public |
| `/callback` | OAuth token landing | blank + redirect (`/callback`) | public |
| `/accept-invitation` | verify token, route to login or `/invitations` | centred card (`/accept-invitation`) | public |
| `/invitations` | list + accept/decline pending invitations | centred card list (`/invitations`) | auth |
| `/` | resolve "my organisation" → redirect to `/org/<slug>` or picker | centred (`/org`) | auth |
| `/org/[slug]` | overview: stat tiles (facilities, staff, children, pending consents) + onboarding checklist | org sidebar (`/org/[slug]/hub`) | ACTIVE member or platform admin |
| `/org/[slug]/setup` | 4-step wizard + status panels | sidebar-less stepper (`/org/[slug]/setup`) | member of non-ACTIVE org |
| `/org/[slug]/facilities` | facilities table (type, licence, compliance, members) + create | org sidebar + table (`/clinic/patients` list recipe) | member |
| `/org/[slug]/facilities/[facilityId]` | facility detail: tabs Overview / Staff / Rooms / Children | org sidebar + tabs (`/clinic` detail) | member |
| `/org/[slug]/staff` | organisation members + facility staff, invite form, status actions | org sidebar + table (`/org/[slug]/members`) | member |
| `/org/[slug]/children` | roster across facilities: affiliation type/status/data scope, consent state | org sidebar + table (nursery roster API, no parent UI) | member |
| `/org/[slug]/settings` | profile, contact, branding colours/logo | org sidebar + form (`/org/[slug]/settings`) | org ADMIN |
| `/admin` | platform console home (links) | admin sidebar (`/admin`) | ADMIN/SUPERADMIN |
| `/admin/organisations` | status tabs, create org, onboard nursery, review dialog, resend invite | admin sidebar + table (`/admin/organizations`) | ADMIN/SUPERADMIN |

Every data screen ships `loading.tsx`, an empty state and an error state.

## 5. Dependencies

All versions in §1.2 are the parent's. Additions not in the parent: **none**. Removed from the parent's web app: `framer-motion`, `recharts`, `react-markdown`, `react-error-boundary` (reasons in §1.2). Root-level additions that are tooling, not runtime: `prettier ^3.9.5` (the parent pins it in `apps/api`; hoisted to root so web code has a formatter, D-012).

## 6. Work breakdown

All twelve steps were completed on 2026-12-24 (PRs #1–#9 on `main`). Notes on scope changes are in `decisions.md` D-018.

Each step is a `feat/<step>` branch → PR → squash-merge. Acceptance check runs `pnpm install`, `pnpm lint`, `pnpm type-check`, `pnpm build` once they exist.

- [x] **S1 Repo foundation** — `.nvmrc`, root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.editorconfig`, `.prettierrc`, `packages/config`, `AGENTS.md`, `README.md`, `apps/web/.env.example`, CI workflow. Accept: `pnpm install` succeeds; CI file parses.
- [x] **S2 Shared packages** — `packages/types`, `packages/api-client`, `packages/ui` copied and renamed; each `type-check`s. Accept: `pnpm type-check` green.
- [x] **S3 App skeleton** — `apps/web` with `next.config.ts`, `globals.css` (tokens + Inter), root layout with server-user promise, providers, `proxy.ts`, `error.tsx`, `not-found.tsx`, `loading.tsx`, placeholder home. Accept: `pnpm build` green; `pnpm dev` serves `/`.
- [x] **S4 Auth flow** — `/login`, `/forgot-password`, `/reset-password`, `/callback`, `/accept-invitation`, `/invitations`, `lib/api/auth.ts`. Accept: build green; pages render without API (error state shown).
- [x] **S5 Org shell + guard** — `OrgProtect`, `org-theme.ts`, org layout with sidebar + mobile nav, `/` resolver, `/org/[slug]` overview with stat tiles and checklist, `lib/api/organizations.ts` + `orgKeys`, `hooks/use-organizations.ts`. Accept: build green; loading/empty/error states present.
- [x] **S6 Setup wizard** — `/org/[slug]/setup` with RHF + Zod steps, status panels, `Stepper` component. Accept: build green.
- [x] **S7 Facilities** — list + detail (Overview/Staff/Rooms tabs), create facility dialog, `lib/api/facilities.ts`, `DataTable`, `FilterBar`, `StatusBadge`. Accept: build green.
- [x] **S8 Staff** — org members + facility staff table, invite form, status actions, `ConfirmDialog`. Accept: build green.
- [x] **S9 Children roster** — cross-facility roster table with affiliation/consent badges, facility filter, `lib/api/roster.ts`. Accept: build green.
- [x] **S10 Settings + admin console** — `/org/[slug]/settings` (RHF form, branding), `/admin` layout, `/admin/organisations` with status tabs, create, onboard nursery, review dialog. Accept: build green.
- [x] **S11 Tests + CI hardening** — Vitest for `lib/access.ts`, `safe-next.ts`, `org-theme.ts`, query-key factories, zod schemas; `test` task in turbo and CI. Accept: `pnpm test` green locally and in the workflow file.
- [x] **S12 Docs** — `CLAUDE.md`, `README.md` final, `api-contract.md`, tick this list.

## 7. Assumptions and decisions

All logged in `decisions.md`: D-001 source repo, D-002 shared backend, D-003 users, D-004 scope, D-005 roles, D-006 web only, D-007 Vercel, D-008 scope/names/copy-once, D-009 versions, D-010 git workflow, D-011 brand assets, D-012 Prettier at root, D-013 error boundaries, D-014 load Inter, D-015 RHF + Zod, D-016 Vitest for unit tests.
