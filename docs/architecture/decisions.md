# Decisions log — upllyft-B2B

Every choice made on the human's behalf while building this repo from the
`ADOPT_PARENT_ARCHITECTURE.md` runbook. Newest at the bottom. Each entry
states the decision, why, and what would change it.

Dates are absolute. "Parent" means the source repository described in D-001.

---

## D-001 — The source repository is `pocProjectWorkspace/upllyft`, not `upllyft-parent` (2026-12-24)

**Decision.** Treat `https://github.com/pocProjectWorkspace/upllyft` (default branch `main`, HEAD `9eda9ea`, 2026-12-18) as the parent. It is cloned read-only at `../upllyft-parent`.

**Why.** The runbook names `pocProjectWorkspace/upllyft-parent`, which does not exist (`gh repo view` → "Could not resolve to a Repository"). The same org holds `upllyft`, a TypeScript Turborepo monorepo whose own docs describe it as the Upllyft platform ("parents, therapists, educators, clinics and nurseries"). The target repo `upllyft-B2B` exists in the same org and is empty, exactly as the runbook states. No other candidate exists in the org.

**Would change if.** A different repository is pointed out. Everything in `docs/architecture/01-*` cites paths under `../upllyft-parent`, so re-mapping is mechanical.

## D-002 — The B2B product shares the parent's API, database and login (2026-12-24)

**Decision.** `upllyft-B2B` is a **frontend-only** sibling. It calls the parent's NestJS API over `NEXT_PUBLIC_API_URL`, uses the same JWT/cookie auth, and stores nothing of its own. No `apps/api`, no Prisma schema, no migrations live here.

**Why.** The parent's locked tenancy design (`../upllyft-parent/docs/tenancy-and-multi-setting-model.md` §0) says: "B2C and B2B are two go-to-market motions over **one** model, not two architectures." The parent already models the B2B account hierarchy (`Organization → Facility → Room`, `FacilityMember`, `ChildAffiliation`, `ChildConsent`) and already ships an organisation onboarding journey (commits `41fc824`, `b98dd4c`). A second API would fork a 5.6k-line schema and break the single-child-record invariant that the whole model exists to protect.

**Consequences.**
- New B2B endpoints are built in the parent API; this repo tracks the contract it consumes in `docs/architecture/api-contract.md` (Phase 4).
- Local dev needs the parent API on `http://localhost:3001` (or a deployed API URL). The README says so.
- Cookies: the parent scopes auth cookies to `.safehaven-upllyft.com` in prod. The B2B host must sit under the same registrable domain for shared login to work; the deployment summary lists this as a manual step.

**Would change if.** The business wants B2B data-residency or billing isolation that the shared model cannot give.

## D-003 — Who the B2B users are (2026-12-24)

**Decision.** Organisations and their facility staff:
- **Account**: `Organization` with `kind ∈ {CLINIC_GROUP, NURSERY_GROUP, SCHOOL_GROUP, NGO}`.
- **Sites**: `Facility` with `type ∈ {CLINIC, NURSERY, SCHOOL}`.
- **People**: `FacilityMember` roles `OWNER, ADMIN, CLINICAL_LEAD, THERAPIST, INCLUSION_LEAD, KEYWORKER, RECEPTION, BILLING`, plus platform `ADMIN`/`SUPERADMIN` for support.

**Why.** Brief field was blank. These are the exact enums the parent defines for B2B tenancy (tenancy doc §3–4). "Employers" and "partners" are not modelled by the parent and are left out.

## D-004 — Main things B2B users need to do (2026-12-24)

**Decision.** Initial scope, in order: sign in / accept invite → organisation onboarding → organisation overview dashboard → facilities list/detail → staff & invitations → children roster (affiliations, consent status, rooms) → observations/screenings & referrals (read-first) → organisation settings & billing (read-first).

**Why.** Brief field was blank. Derived from the parent's facility capability map (`packages/types/src/facility.ts`), the nursery roadmap (`docs/nursery-early-identification-roadmap.md`) and the clinic-management build plans. Read-first screens avoid inventing write endpoints the parent API does not have.

## D-005 — Roles and permissions (2026-12-24)

**Decision.** Authority comes from membership rows, not the platform `Role` enum. Client-side gating uses `FacilityMember.role` and `FACILITY_CAPABILITIES[facility.type]`; platform `ADMIN`/`SUPERADMIN` are always accepted (the parent's RolesGuard lets SUPERADMIN bypass everything, and its CLAUDE.md warns that front-ends must accept both).

**Why.** Tenancy doc §8.2: the platform `ORGANIZATION` role is dead and "we should stop adding to `Role`".

## D-006 — Web only, no mobile app (2026-12-24)

**Decision.** One Next.js app. No Expo app in this repo.

**Why.** Brief field was blank. The parent's mobile app is parent-facing (Mira, screenings, journey). B2B workflows here are admin/desk work (rosters, staff, settings). Adding Expo would also double the toolchain for no screen the brief asks for. The monorepo shape leaves room for `apps/mobile` later.

## D-007 — Hosting target: Vercel for the web app (2026-12-24)

**Decision.** `apps/web/vercel.json` mirrors the parent's. No deploy is performed; the manual steps are listed in `04-summary.md`.

**Why.** The parent deploys every web app to Vercel (CLAUDE.md "Deployment"). Same platform keeps the `/api/:path*` rewrite and cookie topology identical.

## D-008 — Monorepo shape, package scope and names (2026-12-24)

**Decision.** Same Turborepo + pnpm workspace shape as the parent: `apps/web` plus `packages/{ui,api-client,types,config}`. Package scope is `@upllyft-b2b/*`; the web app is `@upllyft-b2b/web`; product title "Upllyft for Organisations". Shared packages are **copied once** from the parent (not consumed as a dependency) and trimmed to what the B2B app uses.

**Why.** Ground rule 7 asks for renamed scopes with no stray parent identifiers; ground rule 3 asks for the same structure. The parent's packages are private and unpublished, so a shared-package dependency would need a registry or git submodule the parent does not have. "Upllyft" itself is the brand, not a parent identifier, so it stays.

**Sync strategy.** `docs/architecture/03-*` §2 records the parent commit each copied file came from so a later diff is cheap.

## D-009 — Toolchain versions follow the parent exactly (2026-12-24)

**Decision.** Node `20.11.0` (`.nvmrc`), `pnpm@10.23.0` (`packageManager`), Turbo `^2.8.3`, and the same Next/React/Tailwind/TanStack/RHF/Zod/Radix versions as `apps/web-main`. Local machine runs Node 24.16 without a version manager; builds were verified on it and CI pins `.nvmrc`. Noted under "Blocked / environment" below.

## D-010 — Git workflow (2026-12-24)

**Decision.** Short-lived `feat/<step>` branches, PRs opened and squash-merged with `gh` using the `pocProjectWorkspace` account (the active `AITeamTocumulus` account has read-only access to the target; checked via the GitHub API). The very first commit goes straight to `main` because an empty repo cannot take a PR. Conventional-commit messages with scopes, as in the parent's history.

## D-011 — Reuse the Upllyft logo and favicon (2026-12-24)

**Decision.** Copy `logo.png` and `favicon.ico` from the parent's `apps/web-main/public/`. Leave `Mira.png` and the Next boilerplate SVGs behind.

**Why.** The parent has no `LICENSE` file and every package is private (all rights reserved by default). Both repos belong to the same GitHub organisation, so the brand mark is the owner's own asset and "Upllyft for Organisations" is a product of the same brand. Third-party assets: lucide-react (ISC) and Inter (SIL OFL via Google Fonts) are permissively licensed.

## D-012 — Prettier at the repo root (2026-12-24)

**Decision.** Add `prettier ^3.9.5` and a root `.prettierrc` with the parent's API settings (`singleQuote: true`, `trailingComma: "all"`). No husky or lint-staged, matching the parent.

**Why.** The parent formats only `apps/api`; its web code has no formatter. Ground rule 5 allows a dependency the parent does not use when listed with a reason: a formatter is the cheapest way to keep a greenfield codebase consistent, and the settings are the parent's own.

## D-013 — Route-level error boundaries (2026-12-24)

**Decision.** Ship `error.tsx` and `not-found.tsx` at the app root and `error.tsx` under `/org/[slug]` and `/admin`.

**Why.** The parent has none (B §3), but the runbook's Phase 4 step 4 asks for error boundaries and every screen must have an error state. App Router's file convention is the parent-native way to do it without a library.

## D-014 — Load Inter with `next/font/google` (2026-12-24)

**Decision.** `globals.css` keeps `--font-sans: "Inter", system-ui, sans-serif` and the root layout loads Inter (400–700) through `next/font/google`, assigning it to the `--font-sans` variable.

**Why.** The parent declares Inter but never loads it, so production renders in system-ui (C §1). The intent in the token is clear; loading the font makes the B2B app match the design the parent specified rather than the accidental fallback. Inter is SIL OFL. This is an intentional parity difference and is listed in `04-summary.md`.

## D-015 — Forms use React Hook Form + Zod (2026-12-24)

**Decision.** All B2B forms use `react-hook-form` with `zodResolver` through the `Form*` wrappers that `@upllyft/ui` already exports.

**Why.** The parent's CLAUDE.md states "React Hook Form + Zod for forms", the ui package ships the wrappers, and the dependencies are already declared in web-main. Web-main simply never adopted them (B §1). Following the documented convention rather than the accidental one gives validation, error display and submit state for free on every B2B form.

## D-016 — Unit tests with Vitest (2026-12-24)

**Decision.** `apps/web` gets Vitest for pure modules (access helpers, `safe-next`, `org-theme`, query keys, zod schemas). No component or e2e tests in this pass.

**Why.** The parent has no web tests at all; its only runner is Jest in the API. The runbook's Phase 4 step 7 asks for tests of the established patterns. Vitest is the standard runner for Next/TS projects without a Jest setup and needs no Babel config. Listed as a dependency the parent does not use, with this reason.

## D-017 — A separate thin API was considered and rejected (2026-12-24)

**Decision.** No `apps/api` in this repo, even a thin NestJS service sharing the parent's Prisma schema.

**Why.** The backend map (A, synthesis section) notes real friction in the parent API: 85 eager modules, hard-required Stripe/Google keys at boot, unguarded crons. A thin sibling service was weighed. It would still need a copy of the 6,075-line schema to generate a client, and two services writing the same tables with two migration histories is the fork the tenancy design forbids. The friction belongs in the parent's own backlog; this repo stays frontend-only (D-002).

## D-018 — Build-step adjustments during Phase 4 (2026-12-24)

**Decision.** Steps S7+S8 (facilities, staff) and S9+S10 (children, settings, admin) were each delivered as one branch, because they share the `DataTable`, `FilterBar`, `ConfirmDialog` and roster components; splitting them would have meant merging half-wired components. Tests (S11) were written alongside each step rather than at the end, so S11 only added the edge-gate and JWT-expiry tests. Roster **placement** (move a child between rooms / change keyworker) has its hook and API function but no UI yet; it is listed as a follow-up in `04-summary.md`.

**Why.** Runbook Phase 4: "If a step turns out bigger than planned, split it, note the change in `decisions.md`, and keep going." Here the opposite held: the natural unit was larger than the planned step.

## D-019 — Site creation is limited to nurseries and schools (2026-12-24)

**Decision.** The "Add site" dialog offers CLINIC but disables it with an explanation; only NURSERY and SCHOOL can be created from this app.

**Why.** `FacilitiesService.create` in the parent API rejects `type === 'CLINIC'` because clinics are onboarded through its legacy clinic path with regulatory verification (A §7). Showing the option with the reason is clearer than hiding it or letting the API error surface.

## D-020 — Vite pinned to v6 for Node 20.11 (2026-12-24)

**Decision.** Root `package.json` has `pnpm.overrides.vite = "^6.3.5"` and the Vitest config is `vitest.config.mts`.

**Why.** Vitest 3 pulls vite 7 by default, which is ESM-only and requires Node 20.19 or newer. The toolchain is pinned to Node 20.11.0 to match the platform (D-009), and CI failed with `ERR_REQUIRE_ESM`. Vite 6 is a supported Vitest 3 peer and runs on Node 20.11. Remove the override when the platform moves its Node pin.

## D-021 — Hosting domain: `orgs.safehaven-upllyft.com` (2026-12-24)

**Decision.** The production host for this app is `orgs.safehaven-upllyft.com`, a sibling of the hub (`app.safehaven-upllyft.com`), with previews on Vercel's default `*.vercel.app` hosts. `NEXT_PUBLIC_APP_URL=https://orgs.safehaven-upllyft.com`, `NEXT_PUBLIC_APP_MAIN_URL=https://app.safehaven-upllyft.com`, `NEXT_PUBLIC_API_URL` = the platform API origin.

**Why.** Shared sign-in requires the host to sit under a registrable domain the API client scopes cookies to (`.safehaven-upllyft.com` or `.upllyft.com`, `packages/api-client/src/client.ts`). `safehaven-upllyft.com` is the domain the platform actually serves today and its API CORS allowlist already matches `*.safehaven-upllyft.com`, so no CORS change is needed for production. Preview hosts on `*.vercel.app` cannot share cookies and need `CORS_EXTRA_ORIGINS` on the API; they work with a separate sign-in, which is fine for previews.

**What it settles.**
- CORS: production is covered by the existing regex; `http://localhost:3010` is added for local dev in the platform PR (`feat/org-app-support`); previews need `CORS_EXTRA_ORIGINS=https://<preview>.vercel.app` if they must call the API.
- Invitation emails: the platform PR adds `ORG_APP_URL`; set it to `https://orgs.safehaven-upllyft.com` on the API so organisation-admin invitation links land in this app.
- DNS: one CNAME `orgs` → Vercel (`cname.vercel-dns.com`), DNS-only in Cloudflare like the other hosts. Not done here (runbook limit); listed in `04-summary.md`.

**Would change if.** The platform moves to `upllyft.com`; the client already scopes cookies there too, so only the env values change.

## D-022 — Platform-side changes go in as an unmerged PR (2026-12-25)

**Decision.** Items 6–8 of the follow-up list (org-wide roster endpoint, clinic creation via `POST /facilities`, memberships on `/auth/me`) plus the `ORG_APP_URL`/CORS change were implemented on a branch of `pocProjectWorkspace/upllyft` and opened as PR #93. The PR is **not merged**.

**Why.** Merging to that repo's `main` auto-deploys the API to production (Railway) and the hub to Vercel. That is an outward-facing, hard-to-reverse action the human should take after review; the runbook's autonomy covered this repository only. The B2B app was wired to work both with and without the PR (404 fallback for the roster, optional `facilityMemberships`, API rejection surfaced for clinic creation), so nothing here is blocked on it.

**Diff hygiene.** The platform repo's touched files are not Prettier-formatted and its CI does not enforce it, so the PR keeps the files' existing formatting and limits itself to the intended hunks (+272/−69 across 14 files plus three new specs).

## D-023 — Clinic portal ported as a per-facility workspace (2026-12-25)

**Decision.** The platform's `/clinic` section is ported into this app at `/org/[slug]/clinic/[facilityId]/...`, one workspace per CLINIC facility, entered from the facility page ("Open clinic workspace"). The layout reproduces the platform's clinic sidebar (Dashboard, Patients, Therapists, Today's Board, Outcomes, Messages, Revenue, Settings) with sections not yet ported marked "Soon"; Patients is the first section ported, screen for screen (list with intake-queue cards, walk-in dialog, assign dialog, detail with Demographics / Case & IEP / Outcomes / Screening tabs and the consent panel).

**Why.** The platform clinic portal is role-and-token based: `@Roles(ADMIN, THERAPIST)` and `resolveClinicScope()` pin a user to the single clinic on their JWT. An organisation here may run several clinics and its admins hold any platform role, so the facility must be explicit in the URL and in every request (`?facilityId=`). The platform change that honours it is PR #94 (open, unmerged, same policy as D-022); until it is deployed the screens degrade to the API's error states rather than silently showing another clinic's data.

**Access (client side, `useClinicAccess`).** Open the workspace: org access (`OrgProtect`'s `hasAccess`) and the facility belongs to the org. Admin actions (New Patient, Assign, status): org ADMIN, platform staff, or facility OWNER/ADMIN. The API enforces every call independently. The DocuSign consent endpoints stay platform-role gated, so the send button is shown only to platform `ADMIN`/`THERAPIST` accounts.

**Left as on the platform.** No `ieps` in the detail payload today (the Case & IEP tab shows the goal count and sessions, and goals when the API adds them); Messages is disabled on the platform too; the dashboard derives its tiles from list totals because the platform has no dashboard endpoint. `recharts` is loaded through `next/dynamic` so it stays out of the first-load bundle.

## D-024 — Therapists section ported; two departures from the platform page (2026-12-28)

**Decision.** `/org/[slug]/clinic/[facilityId]/therapists` ports the platform's directory (card grid, search, Specialty / Availability / Credential filters, Add Therapist), the detail page (header, performance tiles, Caseload / Schedule / Session Types / Credentials tabs, Edit Schedule and Edit Session Types dialogs, credential documents) and the consolidated schedule (Day / Week / List). Platform PR #95 (stacked on #94) adds `?facilityId=` to the therapist endpoints.

**Departures, both deliberate.**
1. **Verify Licence form.** The platform API has `PATCH /admin/therapists/:id/credentials` but its detail page has no control for it, so a clinic admin on the platform cannot make a therapist assignable without a platform admin. The Credentials tab here has a small licence number / expiry / status form for `canManageClinic`. It is the gate behind "Assign & Create Case".
2. **Edit Schedule sends the User id.** The platform page passed the profile id to a route that resolves the User id (`resolveTherapistProfile`), so its dialog 404s. Both ids are in `TherapistDetail`; the dialog here takes `userId`.

**Kept as on the platform.** Credential *documents* (`/admin/therapists/:id/credentials`) stay platform-ADMIN only and unscoped, so the Documents section is read-only for everyone else, with a note; delete now asks for confirmation (`ConfirmDialog`) instead of deleting on click. Booking rows link to the hub. New session types default to AED when the facility has an emirate, otherwise INR (the platform reads a deployment-wide region; the facility's emirate is the only locale signal here).

**Platform fix carried in PR #95.** The consolidated schedule padded every active therapist on the platform as an empty column; it is now facility-scoped like the bookings.

---

## Blocked / environment

- **No Node 20 locally.** No nvm/fnm/volta on the machine; Node 24.16 was used for local checks. CI uses `.nvmrc`. Not installing a version manager system-wide (outside the workspace).
- **Parent API not running locally.** Screens were verified for loading/empty/error states against an unreachable API and via type-check/build; happy-path data rendering needs a running parent API with seeded org data (`pnpm --filter @upllyft/api db:seed:org` in the parent).
- **No deploy.** `apps/web/vercel.json` is ready; creating the Vercel project, env vars and domain is listed in `04-summary.md` as a manual step (runbook limit: no production deploys or DNS changes).
- **Invitation email links** are generated by the parent API from its `FRONTEND_URL`, so today they point at the hub, not this app. Listed as a manual follow-up.
