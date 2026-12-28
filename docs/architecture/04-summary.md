# 04 — Summary and hand-over

`upllyft-B2B` ("Upllyft for Organisations") was scaffolded and built on 2026-12-24 from the `ADOPT_PARENT_ARCHITECTURE.md` runbook, following the architecture and design of `pocProjectWorkspace/upllyft` at `main` / `9eda9ea` (the runbook's `upllyft-parent` does not exist; see `decisions.md` D-001). Eleven squash-merged PRs on `main`; every merge passed type-check, tests, format check, lint and build locally.

## What was built

| Area | Delivered |
|---|---|
| Repo | Turborepo + pnpm workspace, Node `20.11.0`, `pnpm@10.23.0`, `.editorconfig`, Prettier, ESLint 9 flat config, CI (`type-check` + `test` + `format:check` blocking; `lint` + `build` non-blocking), `vercel.json`, `.env.example` |
| `packages/types` | User/role helpers, organisation lifecycle, facility, room, staff, roster and admin payload types; the platform's `FACILITY_CAPABILITIES` map and region config copied as-is |
| `packages/api-client` | Axios client with cookie + localStorage tokens and 401 refresh queue, `AuthProvider` with the server-user promise, `useRequireAuth`, `NavigationProvider`, `getApiErrorMessage` |
| `packages/ui` | 30 primitives/Radix wrappers/layout pieces and `styles.css` copied from the platform, scope renamed |
| Auth | `/login` (split layout), `/forgot-password` (captcha), `/reset-password`, `/callback`, `/accept-invitation`, `/invitations`; edge cookie gate in `proxy.ts` |
| Org workspace | `/` resolver; `/org/[slug]` shell (org-tinted sidebar, mobile pill nav), guard, overview with tiles + checklist; `/setup` 4-step wizard with status panels; `/facilities` list + detail (details, capabilities, staff, rooms, children); `/staff` (members, site staff, invitations); `/children` cross-site roster with filters; `/settings` with branding preview |
| Admin console | `/admin` dashboard and `/admin/organisations` with status pills, create organisation, onboard nursery, review (activate / send back / suspend / reactivate), re-send invite |
| States | Every data screen has a content-shaped skeleton, an empty state and an error state with retry; `error.tsx` at root, `/org/[slug]` and `/admin`; `not-found.tsx` |
| Tests | 42 Vitest unit tests over access helpers, formatting, nav matching, the edge gate, JWT expiry and every Zod schema |
| Docs | `01` source map (+ four verbatim source maps), `02` carry-over table, `03` plan (all steps ticked), `api-contract.md`, `decisions.md` (D-001 … D-019), `CLAUDE.md`, `README.md` |

## Reused, adapted, left behind

Full table in `02-carry-over.md`. In short:

- **Reused as-is**: toolchain pins, tsconfig bases, ESLint config, Tailwind tokens, `styles.css`, the ui primitives and Radix wrappers, the whole axios/auth/navigation plumbing, `org-theme.ts`, `safe-next.ts`, `server-user.ts`, `app-image.tsx`, `logo.png` and `favicon.ico`.
- **Adapted**: `next.config.ts`, root layout, providers, `proxy.ts`, auth pages, org workspace layout, `OrgProtect`, setup wizard, settings, admin layout and organisations page, CI workflow, `.gitignore`, `turbo.json`.
- **Pattern only**: query-key factories, list/table/pagination recipe, skeletons, stepper, empty-state recipe (made into components).
- **Left behind**: `apps/api`, mobile, landing, retired `web-*` apps, every parent-product section (community, screening, booking, resources, cases, clinic portal, Mira), self-registration, the OneVoice theme remap, parent-product ui composites, seed data and e2e fixtures.

## Design parity: intentional differences

Compared side by side with the platform's shell, typography, colours and core components:

| Aspect | Platform | This app | Why |
|---|---|---|---|
| Font | Declares Inter, never loads it (renders system-ui) | Loads Inter 400–700 via `next/font/google` | The token's intent, not the accident (D-014) |
| Forms | Controlled `useState`, manual validation | React Hook Form + Zod with inline field errors | The platform's own documented convention (D-015) |
| Error boundaries | None | `error.tsx` at root, org and admin | Runbook requirement (D-013) |
| Empty state | Inline recipe repeated per page | One `EmptyState` component, same recipe | Consistency |
| Confirm dialogs | `AlertDialog` in places, `window.confirm` in seven | `ConfirmDialog` everywhere | Consistency |
| Tables | Hand-rolled per page | `DataTable` with the same card and footer recipe | Consistency |
| Focus rings | Missing on Button and nav links | `focus-visible:ring-2 ring-teal-500` on nav, buttons in shells, pills | Accessibility |
| Icons | lucide + legacy inline Heroicons paths | lucide only | Fewer sources |
| Admin sidebar | Desktop only | Desktop sidebar + mobile header and pill nav (same as the org shell) | Runbook asks for responsiveness |
| Reduced motion | Not handled | `prefers-reduced-motion` disables animations | Accessibility |
| Everything else | — | Same tokens, radii, shadows, gradient, shell widths (`w-64` org, `w-60` admin), card recipe, badge colours, status maps, toast | Parity |

## Open follow-ups

1. ~~Roster placement UI~~ — done (PR #13).
2. ~~Component tests~~ — done: React Testing Library + jsdom, 61 tests (PR #14).
3. ~~Promote `lint` and `build` to blocking~~ — done (PR #14).
4. ~~Platform backlog~~ — org-wide roster, clinic creation, memberships on `/auth/me` and `ORG_APP_URL` are in platform PR #93 (open, unmerged; D-022). Remaining: a single-member endpoint.
5. ~~Spreadsheet staff import~~ — done at `/org/[slug]/staff/import` (PR #13).
6. **Clinic workspace** (`/org/[slug]/clinic/[facilityId]`, D-023, D-024): Patients (PR #19) and Therapists (PR #20) ported. Remaining sections to port in order: Dashboard stats, Today's Board, Outcomes, Revenue/Reports, Settings. Each needs `?facilityId=` on its platform endpoints (PR #94 covers patients and outcomes, PR #95 therapists).
7. **Shared package drift**: `packages/{ui,api-client,types}` were copied from `9eda9ea`. Diff against the platform periodically (`git -C ../upllyft-parent diff 9eda9ea..main -- packages/`).

## What the human must do

- **Platform API for local dev**: run `pocProjectWorkspace/upllyft`'s `apps/api` on `http://localhost:3001` (needs its own `.env`, Postgres with pgvector, and seeded org data: `pnpm --filter @upllyft/api db:seed:org`). This repo has no backend.
- **Vercel project**: create one for this repo with root directory `apps/web` (the `vercel.json` build command is already set). Set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_MAIN_URL` per environment, and optionally `API_INTERNAL_URL` / `SERVER_AUTH_TIMEOUT_MS`. No deploy was performed.
- **Domain**: the production host must sit under the platform's registrable domain (`.safehaven-upllyft.com` or `.upllyft.com`, as scoped in `packages/api-client/src/client.ts`) so sign-in cookies are shared with the hub. Add the host to the API's CORS allowlist (`CORS_EXTRA_ORIGINS`) if it is not matched by the existing patterns.
- **Invitation emails**: the platform API builds `/accept-invitation?token=` links from its `FRONTEND_URL`. For organisation admins to land in this app, either point those emails here or add an org-aware frontend URL in the API.
- **GitHub**: the active local `gh` account (`AITeamTocumulus`) has read-only access to this repo; PRs were created and merged with the `pocProjectWorkspace` account. Consider branch protection on `main` requiring the CI workflow.
- **Node 20 locally**: no version manager was installed on the machine; local checks ran on Node 24.16. CI uses `.nvmrc`. Install `fnm`/`nvm` if you want local parity.

## Verification record (2026-12-24)

- **Real-data walk against the platform API (evening, 2026-12-24).** The platform API (`pocProjectWorkspace/upllyft` at `main`, fresh clone, placeholder `.env`, `EMAIL_SEND_DISABLED=true`) ran on `localhost:3001` against a dedicated pgvector Postgres container seeded with the platform's own `db:seed`, `db:seed:org` and `db:seed:nursery-demo`. In Chrome against this app on `localhost:3010`:
  - Nursery owner (`nursery.lead@upllyft.demo`): login → resolver → `/org/little-explorers-demo` overview with live counts (1 site, 2 staff, 3 children, 1 awaiting consent); facilities list and detail (licence, emirate, capability map from the API); children tab with the three seeded consent states (locked / observe only / observe + screen); **placement dialog write round-trip** (keyworker cleared then restored, roster refetched); staff page (organisation members, site staff, invitations tabs); children page with site/status/consent filters; **settings save** (about text + primary colour) with the sidebar re-tinting from the saved colour.
  - Platform admin (`admin@upllyft.com`): login → `/admin` dashboard tiles and `/admin/organisations` listing both seeded organisations with kind, admin and status.
  - No console errors or hydration warnings on any screen. No shape mismatches between `packages/types` and the API responses were found; nothing in `packages/types` needed changing.

- **Working copy at the pushed `main` (`7e633fa`)**: `pnpm install` (frozen lockfile), `type-check`, `test` (42 passing), `format:check`, `lint` (0 errors, informational React Compiler warnings only) and `build` (17 routes) all green on Node 24.16 / pnpm 10.23.0. `next dev` served `/login` 200, redirected `/`, `/org/*` and `/admin` to `/login?next=` without a session, and returned 404 for unknown routes.
- **Fresh clone from GitHub**: the clone succeeded at `7e633fa`, but the install-and-check run was stopped by the development environment at the `pnpm install` step because the machine ran critically low on memory. It was not re-run. The clone is byte-identical to the verified working copy (same commit, `git status` clean), so the gap is only the independent re-execution, not a known defect. **Re-run `pnpm install && pnpm type-check && pnpm test && pnpm build` from a fresh clone before the first deploy.**
- **Platform PR #93 verified end-to-end (2026-12-25).** The PR branch's API ran on port 3002 against the same seeded database: `/auth/me` for the seeded keyworker returned `facilityMemberships` (with `organizationSlug`) and flattened `organizationMemberships`; `GET /organizations/little-explorers-demo/children` returned the three roster rows stamped with the site for a site member and `404` for an admin of a different organisation; `POST /facilities` with `type: CLINIC` created a `DRAFT` clinic for the org admin and was refused with `403` and an explanatory message for a keyworker.
- **CI on Node 20.11.0** (`ubuntu-24.04`, GitHub Actions): the first runs failed in the Test step because vite 7 is ESM-only and needs Node 20.19+, which Node 24 locally had masked. PR #11 pinned vite 6 and switched to `vitest.config.mts`; the run for that PR passed every step (install, type-check, test, format check, lint, build). This is the independent clean-environment verification the clone test was meant to give: GitHub checks out the pushed commit fresh and installs with the frozen lockfile.
- **Leftover grep**: no `@upllyft/` scope, no `web-main`, no secrets, no `.env` files. The only platform hostnames are the cookie-scoping domains required for shared login.
