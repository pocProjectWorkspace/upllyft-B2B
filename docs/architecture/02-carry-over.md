# 02 — What carries over from the parent

One row per item found in `01-source-architecture.md`. Source paths are relative to `../upllyft-parent` (`main` @ `9eda9ea`).

Classes: **reuse as-is** (copy, rename scope only) · **adapt** (same pattern, B2B content) · **pattern only** (copy the shape and conventions, not the feature) · **leave behind**.

## Tooling and repo foundation

| Item | Source path | Class | Notes |
|---|---|---|---|
| Node pin | `.nvmrc` | reuse as-is | `20.11.0` |
| pnpm pin, turbo dep, root scripts | `package.json` | adapt | rename to `upllyft-b2b`; drop API-only `onlyBuiltDependencies` (prisma, bcrypt, canvas, puppeteer…), keep `esbuild` |
| Workspace globs | `pnpm-workspace.yaml` | reuse as-is | `apps/*`, `packages/*`; drop API-only `ignoredBuiltDependencies` |
| Turbo pipeline | `turbo.json` | adapt | same tasks; `globalEnv` trimmed to the vars this app reads |
| `.gitignore` | `.gitignore` | adapt | drop API/lockfile-specific lines; keep headroom and `*.local.md` rules |
| `.editorconfig` | — (absent) | leave behind → add | runbook asks for one; minimal, matches Prettier settings |
| Prettier | `apps/api/.prettierrc` | adapt | parent only formats the API; adopt the same settings at root so web code has a formatter (logged D-012) |
| ESLint flat config | `apps/web-main/eslint.config.mjs` | reuse as-is | `eslint-config-next` core-web-vitals + typescript |
| tsconfig (Next app) | `apps/web-main/tsconfig.json` | reuse as-is | `strict`, `@/*` → `./src/*` |
| tsconfig bases | `packages/config/tsconfig.{base,nextjs}.json` | reuse as-is | `tsconfig.nestjs.json` left behind |
| `packages/config` eslint preset, tailwind v3 preset | `packages/config/eslint-preset.js`, `tailwind.config.js` | leave behind | dead code in the parent (D §1) |
| CI workflow | `.github/workflows/ci.yml` | adapt | drop `prisma:generate`; keep type-check blocking, lint + build non-blocking initially; `ubuntu-24.04`, pnpm via `packageManager` |
| `AGENTS.md` Vercel block | `AGENTS.md` | reuse as-is | |
| `CLAUDE.md` | `CLAUDE.md` | pattern only | same sections (layout, commands, rules, gotchas), B2B content |
| `README.md` | `README.md` | pattern only | same headings; architecture diagram redrawn |
| Vercel project config | `apps/web-main/vercel.json` | adapt | filter `@upllyft-b2b/web` |
| Commit/branch conventions | git history | reuse as-is | Conventional Commits with scopes; `feat/`, `fix/` branches |

## Shared packages

| Item | Source path | Class | Notes |
|---|---|---|---|
| `packages/types` | `packages/types/src/{user,api,organization,facility,child,region}.ts`, `index.ts`, `package.json`, `tsconfig.json` | reuse as-is | scope renamed; `screening`, `session`, `worksheet`, `community`, `clinical-template`, `therapist-taxonomy`, `resource-journey` **left behind** (parent-product domains) |
| `packages/api-client` client, auth, hooks | `packages/api-client/src/{client,auth,display-name}.ts`, `hooks/{useAuth,useRequireAuth,useNavigation}.tsx`, `index.ts` | reuse as-is | token refresh queue, cookie + localStorage storage, `AuthProvider` with `serverUser` promise |
| `packages/api-client` nav-config | `packages/api-client/src/nav-config.ts` | adapt | `APP_URLS` reduced to `{ main, b2b }`; B2B nav items |
| `packages/api-client` notifications, region, billing | `src/{notifications.ts,billing.ts}`, `hooks/{useNotifications,useRegion}.tsx` | leave behind | parent-product features; re-add when a B2B screen needs them |
| `packages/ui` utils + styles | `packages/ui/src/lib/utils.ts`, `src/styles.css` | reuse as-is | `cn()`, teal/pink `@theme`, base styles |
| `packages/ui` primitives | `Button, Card, Avatar, Badge, Input, label, textarea, separator, skeleton, progress, checkbox, switch, slider, radio-group` | reuse as-is | |
| `packages/ui` Radix wrappers | `dialog, alert-dialog, dropdown-menu, select, tabs, toast, toaster, tooltip, popover, scroll-area, sheet, table, alert, form` | reuse as-is | |
| `packages/ui` hooks | `hooks/{use-toast,use-debounce,use-intersection-observer}.ts` | reuse as-is | `use-command-palette` left behind |
| `packages/ui` composites | `StatCard`, `ProgressRing`, `PageSkeleton`, `NavLink` | reuse as-is | |
| `packages/ui` layouts | `layouts/{PageContainer,Sidebar}.tsx` | reuse as-is | |
| `packages/ui` `AppHeader` | `layouts/AppHeader.tsx` | leave behind | B2B shell owns its chrome like `/org` and `/admin`; header depends on parent nav + notifications |
| `packages/ui` parent-product composites | `ModuleCard`, `TherapistCard`, `WorksheetCard`, `PostCard`, `NotificationBell`, `SOSButton`, `CommandPalette`, `mira-nudge.tsx` | leave behind | parent features (community, marketplace, worksheets, Mira, crisis) |

## Web app skeleton

| Item | Source path | Class | Notes |
|---|---|---|---|
| `next.config.ts` | `apps/web-main/next.config.ts` | adapt | keep rewrite, OAuth redirect, security headers, `transpilePackages`, `optimizePackageImports`, images allowlist; drop legacy-host redirects and `proxyTimeout` |
| `postcss.config.mjs` | `apps/web-main/postcss.config.mjs` | reuse as-is | |
| `globals.css` | `apps/web-main/src/app/globals.css` | adapt | same imports/`@theme`; drop onevoice remap and section-specific utilities |
| Root layout (async cookies → server user promise) | `src/app/layout.tsx`, `src/lib/server-user.ts` | reuse as-is | |
| Providers | `src/app/providers.tsx` | adapt | same QueryClient defaults and order; no Mira/section providers |
| Edge auth redirect | `src/proxy.ts` | adapt | protected prefixes become `/org`, `/admin` |
| `safe-next.ts` | `src/lib/safe-next.ts` | reuse as-is | |
| Auth pages | `src/app/{login,forgot-password,reset-password,callback,accept-invitation,invitations}/page.tsx` | adapt | centred-card layout and flows; copy, titles and feature list are B2B; `/register` **left behind** (B2B users arrive by invitation) |
| Loading skeletons | `src/components/skeletons.tsx` | adapt | content-shaped skeletons for table, stat grid, form |
| `error.tsx` / `not-found.tsx` | — (absent) | leave behind → add | parent has none; runbook asks for error boundaries (D-013) |
| `app-image.tsx` + `image-hosts.ts` | `src/components/app-image.tsx`, `src/lib/image-hosts.ts` | reuse as-is | |
| `sign-out-button.tsx` | `src/components/sign-out-button.tsx` | reuse as-is | |
| `app-frame.tsx` (header prefix map) | `src/components/app-frame.tsx` | leave behind | no shared header in the B2B app |

## Org / admin patterns (closest to B2B)

| Item | Source path | Class | Notes |
|---|---|---|---|
| Org workspace layout (sidebar + mobile nav, org CSS vars) | `src/app/org/[slug]/layout.tsx` | adapt | becomes the main B2B shell; nav items are B2B |
| `OrgProtect` guard (membership + redirect-to-setup) | `src/components/org/org-protect.tsx` | adapt | same logic; also accepts facility membership |
| `org-theme.ts` CSS vars | `src/components/org/org-theme.ts` | reuse as-is | |
| Org picker / resolver | `src/app/org/page.tsx` | adapt | |
| Setup wizard | `src/app/org/[slug]/setup/page.tsx` | adapt | same 4 steps, same endpoints; team step points at facility staff |
| Org dashboard / hub | `src/app/org/[slug]/{page,hub/page}.tsx` | pattern only | stat tiles + checklist; B2B metrics |
| Members table + invite + bulk modal | `src/app/org/[slug]/members/page.tsx`, `components/org/bulk-invite-modal.tsx` | pattern only | rewritten on TanStack Query (parent uses `useEffect`) |
| Org settings/branding | `src/app/org/[slug]/settings/page.tsx` | adapt | |
| Org API functions + `orgKeys` | `src/lib/api/organizations.ts` | adapt | keep org/setup/member/invitation functions; drop communities, events, families, bookings, resources |
| Admin layout (fixed sidebar) | `src/app/admin/layout.tsx` | adapt | platform-admin section for org review |
| Admin organisations page (status tabs, create, review dialog) | `src/app/admin/organizations/page.tsx`, `src/hooks/use-admin.ts`, `src/lib/api/admin.ts` | adapt | keep organisation + nursery onboarding functions only |
| Clinic query-key factory | `src/clinic/lib/query-keys.ts` | pattern only | per-section key factory |
| Clinic admin sidebar with capability filtering | `src/clinic/components/admin-sidebar.tsx` | pattern only | facility-role/capability-filtered nav |
| Clinic list pages (table, pagination, filters) | `src/clinic/patients/…` | pattern only | |
| Therapist spreadsheet import | `src/components/onboarding/…`, `src/lib/api/onboarding.ts` | leave behind (phase 1) | re-add if staff import is needed |
| Facilities / rooms / roster | API only: `apps/api/src/facilities`, `src/nursery` | adapt (consume) | no parent web UI exists; B2B screens are new, built on parent patterns |

## Parent product features

| Item | Source path | Class | Notes |
|---|---|---|---|
| Community, screening, booking, resources, cases, clinic-portal, moments, feed, dashboard, profile, bookmarks, care, claim, consent | `src/app/{community,screening,booking,resources,cases,clinic-portal,moments,…}`, `src/{community,screening,booking,resources,cases,clinic}/` | leave behind | parent-only screens |
| Mira (AI guide) | `src/components/mira/`, `packages/ui/src/mira-nudge.tsx`, `public/Mira.png` | leave behind | parent-facing feature |
| Parent onboarding stepper | `src/app/onboarding/` | pattern only | stepper mechanics only |
| Legal pages, FAQ, banner ads, commissions, system settings, verification, moderation | `src/app/admin/{legal,faq,banner-ads,organization-commissions,system,verification,content}` | leave behind | platform-console features outside B2B scope |
| `apps/api` | `apps/api/**` | leave behind (consume remotely) | D-002: shared backend |
| `apps/landing`, `apps/mobile`, retired `apps/web-*` | | leave behind | D-006 |
| Seed data, e2e fixtures | `apps/api/prisma/seed*`, `apps/api/test/` | leave behind | |
| Stray root docs | `PERFORMANCE_AUDIT.md`, `*SSO*.md`, `UPLLYFT_INTEGRATION.md`, `Clinic Mgmt/` | leave behind | referenced by path from `01-*` where relevant |

## Assets

| Item | Source path | Class | Notes |
|---|---|---|---|
| `logo.png`, `favicon.ico` | `apps/web-main/public/` | reuse as-is | same owner; D-011 |
| `Mira.png`, Next boilerplate SVGs | `apps/web-main/public/` | leave behind | |
| Fonts | none loaded in parent web | adapt | load Inter via `next/font/google` so `--font-sans` resolves (D-014) |
| lucide-react icons | dependency | reuse as-is | |
