# Upllyft for Organisations

The B2B web app for organisations on the Upllyft platform: clinic groups, nursery groups, school groups and NGOs manage their facilities, staff and children's affiliations here. It is a frontend-only sibling of the Upllyft platform repository and talks to the same API, database and login.

## Architecture

```
   ┌──────────────────────────────────────────────────────────────┐
   │  apps/web  (Next.js 16, port 3010)                           │
   │  /login /accept-invitation /invitations    auth, by invite   │
   │  /org/[slug]        overview, setup wizard, facilities,      │
   │                     staff, children, settings                │
   │  /admin             platform console: organisation review    │
   └───────────────────────────────┬──────────────────────────────┘
                                   │  /api/* rewritten to NEXT_PUBLIC_API_URL
                                   ▼
                         ┌──────────────────┐
                         │  Upllyft API     │  NestJS, in the platform repo
                         │  (:3001)         │  shared Postgres, shared JWT
                         └──────────────────┘
```

## Quick start

Prerequisites: Node `20.11.0` (`.nvmrc`), pnpm `10.23.0` (pinned in `package.json`; pnpm switches to it automatically), and the Upllyft API running on `http://localhost:3001`.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev                      # http://localhost:3010
```

Checks:

```bash
pnpm lint
pnpm type-check
pnpm test
pnpm build
pnpm format:check
```

## Layout

| Path                  | Package                   | What it owns                                                        |
| --------------------- | ------------------------- | ------------------------------------------------------------------- |
| `apps/web`            | `@upllyft-b2b/web`        | The Next.js app: routes, shell, hooks, API functions                |
| `packages/ui`         | `@upllyft-b2b/ui`         | Design tokens (`styles.css`) and shared React components            |
| `packages/api-client` | `@upllyft-b2b/api-client` | Axios client with token refresh, `AuthProvider`, navigation helpers |
| `packages/types`      | `@upllyft-b2b/types`      | Shared TypeScript types for API payloads                            |
| `packages/config`     | `@upllyft-b2b/config`     | Shared `tsconfig` bases                                             |

Shared packages export raw TypeScript from `src/index.ts`; the app lists them in `transpilePackages`.

## Tech stack

- Monorepo: Turborepo + pnpm workspaces
- Web: Next.js 16 App Router, React 19, Tailwind CSS v4, Radix UI
- Data: TanStack Query; forms with React Hook Form + Zod
- Tests: Vitest (pure modules)
- Hosting: Vercel (`apps/web/vercel.json`)

## Documentation

- `docs/architecture/01-source-architecture.md` — map of the platform repository this app follows
- `docs/architecture/02-carry-over.md` — what was reused, adapted, patterned or left behind
- `docs/architecture/03-b2b-architecture-and-plan.md` — target architecture and work breakdown
- `docs/architecture/decisions.md` — every decision and assumption, with reasons
- `CLAUDE.md` — conventions and gotchas for working in this repo
