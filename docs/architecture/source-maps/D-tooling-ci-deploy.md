# D — Tooling, CI, Deployment, Non-hub Apps (upllyft-parent reference map)

Source repo (read-only): `C:/Users/UdayaSampanthan/Projects/upllyft-parent`
Scope: everything a scaffolder needs to reproduce this repo's tooling in a new sibling monorepo.
Every claim cites a file path. Anything not read directly from a file is marked **(inferred)**.

Resolved versions (from `pnpm-lock.yaml`, lockfileVersion `'9.0'`):

| Tool | Specifier (where) | Resolved (`pnpm-lock.yaml`) |
|---|---|---|
| typescript | `^5` (web apps), `^5.9.2` (api), `~5.9.2` (mobile), `^5.7.0` (packages) | `5.9.3` |
| eslint | `^9` (web apps), `^9.17.0` (api), `^9.25.0` (mobile) | `9.39.2` |
| typescript-eslint | `^8.19.0` (api only) | `8.54.0` |
| eslint-config-next | `16.1.6` (all Next apps) | `16.1.6` |
| eslint-config-expo | `~10.0.0` (mobile) | `10.0.0` |
| prettier | `^3.4.2` (api only) | `3.9.5` |
| tailwindcss / @tailwindcss/postcss | `^4` / `^4` (all Next apps) | `4.1.18` / `4.1.18` |
| next | `16.1.6` (all Next apps) | `16.1.6` |
| react / react-dom | `19.2.3` (web), `19.1.0` (mobile) | `19.2.3`, `19.1.0` |
| turbo | `^2.8.3` (root) | `2.8.3` |
| expo / react-native | `~54.0.32` / `0.81.5` | `54.0.33` / `0.81.5` |

---

## 1. packages/config

### package.json (`packages/config/package.json`) — quoted in full

```json
{
  "name": "@upllyft/config",
  "version": "0.0.0",
  "private": true,
  "files": [
    "tsconfig.base.json",
    "tsconfig.nextjs.json",
    "tsconfig.nestjs.json",
    "eslint-preset.js",
    "tailwind.config.js"
  ]
}
```

Notes:
- **No `exports`, `main`, `dependencies` or `devDependencies`.** Consumers reach files by path, e.g. `@upllyft/config/tsconfig.base.json` (`packages/types/tsconfig.json`, `packages/api-client/tsconfig.json`). The package relies on pnpm resolving bare sub-paths because there is no `exports` map restricting them.
- Shipped files (all exist in `packages/config/`): `eslint-preset.js`, `tailwind.config.js`, `tsconfig.base.json`, `tsconfig.nestjs.json`, `tsconfig.nextjs.json`. No prettier config, no postcss config, no "react-library" tsconfig.

### tsconfig.base.json (`packages/config/tsconfig.base.json`)

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "strict": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "exclude": ["node_modules", "dist"]
}
```

### tsconfig.nextjs.json (`packages/config/tsconfig.nextjs.json`)

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "jsx": "preserve",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "allowJs": true,
    "incremental": true,
    "plugins": [{ "name": "next" }]
  }
}
```

### tsconfig.nestjs.json (`packages/config/tsconfig.nestjs.json`)

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "module": "CommonJS",
    "moduleResolution": "node",
    "target": "ES2022",
    "outDir": "./dist",
    "declaration": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true
  }
}
```

### eslint-preset.js (`packages/config/eslint-preset.js`) — LEGACY (eslintrc) format

```js
module.exports = {
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  rules: {
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'warn',
  },
  ignorePatterns: ['dist/', 'node_modules/', '.next/', '.turbo/'],
};
```

### tailwind.config.js (`packages/config/tailwind.config.js`) — Tailwind v3-style JS config

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
};
```

### How the shared configs are actually consumed (important for a scaffolder)

A repo-wide grep for `eslint-preset` / `@upllyft/config` across `apps/` and `packages/` (all `.js/.mjs/.cjs/.json/.ts/.css`, excluding node_modules) returned only:

```
packages/api-client/package.json:24:    "@upllyft/config": "workspace:*",
packages/api-client/tsconfig.json:2:  "extends": "@upllyft/config/tsconfig.base.json",
packages/config/package.json:2:  "name": "@upllyft/config",
packages/config/package.json:9:    "eslint-preset.js",
packages/types/package.json:15:    "@upllyft/config": "workspace:*",
packages/types/tsconfig.json:2:  "extends": "@upllyft/config/tsconfig.base.json",
```

So:
- **Only `packages/types` and `packages/api-client` extend `tsconfig.base.json`** via the package name. `packages/ui/tsconfig.json` extends it by relative path: `"extends": "../config/tsconfig.base.json"` and does not list `@upllyft/config` as a dependency (`packages/ui/package.json`).
- **No app extends `tsconfig.nextjs.json` or `tsconfig.nestjs.json`.** Every Next app has a self-contained, create-next-app-style tsconfig (see section 3). `apps/api/tsconfig.json` is the stock Nest CLI tsconfig with no `extends`.
- **`eslint-preset.js` is referenced by nothing.** All Next apps use `eslint-config-next` flat config; API uses `typescript-eslint` flat config; mobile uses `eslint-config-expo/flat`.
- **`tailwind.config.js` is referenced by nothing.** All Next apps are Tailwind v4 via `@tailwindcss/postcss` and `@import "tailwindcss"` in CSS (e.g. `apps/landing/app/globals.css` line 1); theme tokens live in CSS `@theme` blocks, not JS presets.
- `README.md` and `CLAUDE.md` line 22 describe `@upllyft/config` as "shared tsconfig / eslint / tailwind", which overstates its real usage **(inferred: the eslint + tailwind files are dead artefacts of an earlier Tailwind v3 / eslintrc setup)**.

Package-level consumer example — `packages/types/tsconfig.json`:

```json
{
  "extends": "@upllyft/config/tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src"]
}
```

`packages/api-client/tsconfig.json`:

```json
{
  "extends": "@upllyft/config/tsconfig.base.json",
  "compilerOptions": {
    "jsx": "react-jsx",
    "outDir": "./dist",
    "rootDir": "./src",
    "lib": ["ES2022", "DOM", "DOM.Iterable"]
  },
  "include": ["src"]
}
```

App-level example — `apps/web-main/tsconfig.json` (no `extends`; identical in all six retired `web-*` apps, which differ from `apps/landing/tsconfig.json` only in `paths` and the `**/*.mts` include):

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

App-level eslint — `apps/web-main/eslint.config.mjs` (byte-identical in landing and all six retired web-* apps):

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```

Shared package manifests, for the export shape convention (`packages/types/package.json`, `packages/api-client/package.json`, `packages/ui/package.json`): all are `"private": true`, `"version": "0.0.0"`, ship **raw TypeScript** (`"main": "./src/index.ts"`, `"types": "./src/index.ts"`, `"exports": { ".": "./src/index.ts" }`; ui adds `"./styles.css": "./src/styles.css"` and `"sideEffects": false`), with scripts `type-check: tsc --noEmit` and `clean: rm -rf dist`. Consumers must therefore `transpilePackages` them (section 3).

---

## 2. Lint / format

**ESLint**: v9 flat config everywhere; resolved `eslint@9.39.2` (`pnpm-lock.yaml`). No `.eslintrc*` files exist in any app or package (find across `apps/`, `packages/`); the only legacy-format file is the unused `packages/config/eslint-preset.js`.

Per-app flavour:
- 7 Next apps (`web-main`, `landing`, 6 retired `web-*`): `eslint-config-next@16.1.6` → `core-web-vitals` + `typescript` presets (`apps/*/eslint.config.mjs`). Plugins come transitively from eslint-config-next (next, react, react-hooks, import, jsx-a11y, typescript-eslint) — none are listed directly in any app `package.json`.
- `apps/api/eslint.config.mjs`: `@eslint/js` recommended + `typescript-eslint` `recommendedTypeChecked` (with `projectService: true`) + `eslint-plugin-prettier/recommended`; `sourceType: 'commonjs'`; globals node + jest; rules: `no-explicit-any: off`, `no-floating-promises: warn`, `no-unsafe-argument: warn`. Quoted in full:

```js
// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-unsafe-argument': 'warn'
    },
  },
);
```

- `apps/mobile/eslint.config.js` (CommonJS): `eslint-config-expo/flat` + `ignores: ['dist/*']`.

**Prettier**: present **only in apps/api** (`prettier ^3.4.2`, `eslint-config-prettier ^9.1.0`, `eslint-plugin-prettier ^5.2.1` in `apps/api/package.json`; resolved `prettier@3.9.5`). Config `apps/api/.prettierrc`:

```json
{
  "singleQuote": true,
  "trailingComma": "all"
}
```

No root prettier config, no `.prettierignore`, no prettier in any web app or package (find for `.prettierrc*`/`prettier.config.*` returned only `apps/api/.prettierrc`). Web apps therefore have **no formatter**; code style is whatever eslint-config-next enforces.

**Absent**: `.editorconfig`, `.husky/`, `lint-staged`, `commitlint` (find across repo depth 3 found none; root `package.json` has no such devDependencies). No pre-commit hooks of any kind. **(inferred: formatting consistency relies on editor defaults and the CI eslint step.)**

**Lint scripts** — 10 of 10 apps have a `lint` script; 0 of 4 packages do:

| App | `lint` script | Source |
|---|---|---|
| api | `eslint "{src,apps,libs,test}/**/*.ts"` (+ `lint:fix`, `format: prettier --write "src/**/*.ts" "test/**/*.ts"`) | `apps/api/package.json` |
| landing, web-main, web-admin, web-booking, web-cases, web-community, web-resources, web-screening | `eslint` (bare — flat config picks up everything) | `apps/*/package.json` |
| mobile | `expo lint` | `apps/mobile/package.json` |

Packages (`types`, `ui`, `api-client`, `config`) have only `type-check` and `clean` — no lint (`packages/*/package.json`).

**CI gate semantics** (`.github/workflows/ci.yml`, lines 36-52; CLAUDE.md line 98): `pnpm install --frozen-lockfile` → `pnpm --filter @upllyft/api prisma:generate` → `pnpm type-check` (**blocking**) → `pnpm lint` and `pnpm build` (both `continue-on-error`). Runner pinned `ubuntu-24.04`, `NODE_OPTIONS: --max-old-space-size=6144`, Node from `.nvmrc`, pnpm via `pnpm/action-setup@v4`; triggers on `push`/PR to `main`.

---

## 3. TypeScript

**Versions** (`grep '"typescript"'` across all package.json): `^5.9.2` (api), `~5.9.2` (mobile), `^5` (8 Next apps), `^5.7.0` (types, ui, api-client). All resolve to a single `typescript@5.9.3` (`pnpm-lock.yaml`). Root `package.json` has no typescript.

**Strictness**:
- All Next apps + landing: `"strict": true` (`apps/*/tsconfig.json`); nothing beyond strict (no `noUncheckedIndexedAccess`, `noImplicitReturns`, etc.).
- Packages via base: `strict: true`, `forceConsistentCasingInFileNames`, `skipLibCheck`, `isolatedModules`, `declaration` + `declarationMap` + `sourceMap` (`packages/config/tsconfig.base.json`).
- **API is NOT strict** — `apps/api/tsconfig.json`: `"strictNullChecks": true` but `"noImplicitAny": false`, `"strictBindCallApply": false`, `"noFallthroughCasesInSwitch": false`; `module`/`moduleResolution: "nodenext"`, `target: "ES2023"`, `jsx: "react"`, decorators on, `removeComments`, `incremental`, `baseUrl: "./"`. `apps/api/tsconfig.build.json` extends it, includes `src`, excludes `test`, `**/*spec.ts`, `src/mainbk.ts`.
- Mobile: `extends: "expo/tsconfig.base"`, adds `strict: true` (`apps/mobile/tsconfig.json`).

**Path aliases** — `@/*` everywhere, but to different roots:
- `web-main` and the six retired web apps: `"@/*": ["./src/*"]` (`apps/web-*/tsconfig.json`).
- `landing`: `"@/*": ["./*"]` (no `src/`; `app/`, `components/`, `lib/` at app root) (`apps/landing/tsconfig.json`).
- `mobile`: `"@/*": ["./*"]` (`apps/mobile/tsconfig.json`).
- `api`: none (`baseUrl: "./"` only).
- Packages: none.

**`transpilePackages` convention** — because shared packages export raw `.ts`, every consuming Next app lists them (`apps/web-main/next.config.ts` and all six retired apps):

```ts
transpilePackages: ["@upllyft/ui", "@upllyft/api-client", "@upllyft/types"],
experimental: {
  optimizePackageImports: ["lucide-react", "@upllyft/ui"],
},
```

`apps/landing/next.config.ts` has `transpilePackages: []` and `images: { domains: [] }` — it consumes no workspace package.

Other `next.config.ts` conventions shared by all 7 Next product apps (`apps/web-*/next.config.ts`):
- `const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";`
- A `securityHeaders` array (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`) applied to `/(.*)`.
- `rewrites`: `/api/:path*` → `${API_URL}/api/:path*` (same-origin API proxy).
- `redirects`: `/api/auth/google` → backend directly (comment: "OAuth must hit the backend directly (not proxied) so session cookies work").
- Retired apps additionally honour `NEXT_PUBLIC_<SECTION>_MOVED_TO` to 308 every path to the hub prefix; web-main instead has a `LEGACY_HOSTS` host-match redirect table and `images.remotePatterns` (`**.supabase.co`, `lh3.googleusercontent.com`, `flagcdn.com`, localhost in dev), `formats: ['image/avif','image/webp']`, and `experimental.proxyTimeout: 120_000`.

---

## 4. README.md

`README.md` (55 lines) heading structure:

```
# Upllyft Platform
## Architecture           (ASCII diagram: app.safehaven-upllyft.com hub → NestJS :3001 → Postgres+pgvector, Redis (opt.); landing :3008; mobile)
## Quick Start
## Shared Packages        (table: @upllyft/ui, api-client, types, config)
## Tech Stack
```

Setup instructions section, verbatim (`README.md` "Quick Start"):

```bash
# Prerequisites: Node.js 20+, pnpm
pnpm install
pnpm dev
```

Tech Stack section verbatim:

```
- **Monorepo**: Turborepo + pnpm workspaces
- **Frontend**: Next.js 16, React 19, Tailwind CSS v4
- **Backend**: NestJS 11, Prisma, PostgreSQL
- **Mobile**: Expo, React Native
- **AI**: OpenAI (DALL-E), Anthropic (Claude)
```

Outdated / divergent vs `CLAUDE.md`:
- README says "Node.js 20+, pnpm" with no versions; CLAUDE.md line 7 says toolchain is **pinned**: Node `20.11.0` (`.nvmrc`), `pnpm@10.23.0` (root `package.json` `packageManager`). README should mention `corepack`/`.nvmrc`.
- README's `pnpm dev` runs every app including the six retired ones; CLAUDE.md line 52 warns this is "heavy; prefer filters" and line 58 gives `pnpm --filter @upllyft/web-main dev`. README has no filter guidance.
- README omits the `pnpm --filter @upllyft/api prisma:generate` step that CI runs before type-check (`.github/workflows/ci.yml` line 39) and gives no `.env` setup for the API (`apps/api/.env.example` has ~75 variables).
- README's `@upllyft/config` row ("Shared tsconfig, ESLint, and Tailwind configs") overstates usage — see section 1.
- README does not mention the retired apps still being workspace members (CLAUDE.md line 40), nor the blocking-gate semantics (CLAUDE.md line 98).
- README does not mention the mobile app's own API client or `EXPO_PUBLIC_API_URL`.

---

## 5. Environment handling

**`.env.example` files found** (find `-name '.env*'` excluding node_modules):

```
apps/api/.env.example
apps/api/src/common/logging/.env.example
apps/api/src/email/.env.example
apps/mobile/.env.example
apps/web-booking/.env.example
apps/web-cases/.env.example
apps/web-community/.env.example
apps/web-resources/.env.example
apps/web-screening/.env.example
```

Notably **missing**: `apps/web-main/.env.example`, `apps/web-admin/.env.example`, `apps/landing/.env.example`, no root `.env.example`.

Variable NAMES per file (values omitted):

**apps/api/.env.example** (75 names):
`AI_EMBEDDING_MODEL AI_MAX_COMPLETION_TOKENS AI_MODEL AI_RATE_LIMIT_MAX AI_RATE_LIMIT_TTL AI_TEMPERATURE ALLOWED_FILE_TYPES ANTHROPIC_API_KEY AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SES_FROM_EMAIL AWS_SES_FROM_NAME AWS_SES_REGION BACKEND_URL BREVO_API_KEY BREVO_FROM_EMAIL BREVO_FROM_NAME DATABASE_URL DEMO_SEED_PASSWORD DIRECT_URL EMAIL_DAILY_LIMIT EMAIL_DAILY_RESERVE EMAIL_PROVIDER EMAIL_SEND_DISABLED FRONTEND_URL GOOGLE_AUTH_CALLBACK_URL GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET JWT_EXPIRES_IN JWT_REFRESH_EXPIRES_IN JWT_REFRESH_SECRET JWT_SECRET MAILERSEND_API_KEY MAILERSEND_FROM_EMAIL MAILERSEND_FROM_NAME MAILERSEND_SMTP_HOST MAILERSEND_SMTP_PASS MAILERSEND_SMTP_PORT MAILERSEND_SMTP_USER MAX_FILE_SIZE NEXT_PUBLIC_SUPABASE_URL NODE_ENV ONEVOICE_ERROR_REDIRECT_URL ONEVOICE_SSO_PUBLIC_KEY OPENAI_API_KEY PORT POST_SAVE_TYPE REDIS_HOST REDIS_PASSWORD REDIS_PORT REDIS_URL SENDGRID_API_KEY SENDGRID_FROM_EMAIL SENDGRID_FROM_NAME SESSION_SECRET SMTP_FROM_EMAIL SMTP_FROM_NAME SMTP_HOST SMTP_PASS SMTP_PORT SMTP_USER STRIPE_PUBLISHABLE_KEY STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET SUPABASE_SERVICE_ROLE_KEY THROTTLE_LIMIT THROTTLE_TTL UPLOAD_DEST`

**apps/api/src/common/logging/.env.example** (module-local example, 22 names):
`AWS_REGION CLOUDWATCH_LOG_GROUP ENABLE_CLOUDWATCH_LOGS LOG_ENABLED LOG_ENABLE_AUTH LOG_ENABLE_COMMENTS LOG_ENABLE_COMMUNITIES LOG_ENABLE_EMAIL LOG_ENABLE_ERRORS LOG_ENABLE_EVENTS LOG_ENABLE_HTTP LOG_ENABLE_ORGANIZATIONS LOG_ENABLE_POSTS LOG_ENABLE_QUESTIONS LOG_ENABLE_SECURITY LOG_ENABLE_TRANSACTIONS LOG_INCLUDE_REQUEST_BODY LOG_INCLUDE_RESPONSE_BODY LOG_LEVEL LOG_SAMPLE_RATE LOG_SLOW_REQUESTS LOG_SLOW_REQUEST_THRESHOLD`

**apps/api/src/email/.env.example** (module-local, 16 names):
`AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SES_FROM_EMAIL AWS_SES_FROM_NAME AWS_SES_REGION EMAIL_FROM_ADDRESS EMAIL_FROM_NAME EMAIL_PROVIDER FRONTEND_URL MAILERSEND_API_KEY MAILERSEND_FROM_EMAIL MAILERSEND_FROM_NAME SENDGRID_API_KEY SENDGRID_FROM_EMAIL SENDGRID_FROM_NAME SUPPORT_EMAIL`

**apps/mobile/.env.example**: `EXPO_PUBLIC_API_URL`
(Code also reads `EXPO_PUBLIC_WEB_URL`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` — `apps/mobile/lib/constants.ts` lines 1-27 — not in the example.)

**apps/web-booking, web-cases, web-community, web-resources, web-screening `.env.example`**: each contains only `NEXT_PUBLIC_API_URL`.

**Validation**: **none.** No zod/env schema anywhere for env (grep for `z.object`, `envSchema`, `validationSchema` in `apps/api/src/config`, `apps/api/src/app.module.ts`, `apps/web-main/src/lib`, `packages` → no hits). The API uses `@nestjs/config` with no schema (`apps/api/src/app.module.ts` lines 140-143):

```ts
ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: ['.env', '../.env'],
}),
```

Web apps read `process.env.NEXT_PUBLIC_*` directly with `||` fallbacks. **(inferred: a new repo should add a zod-validated `env.ts` per app; the parent has nothing to copy.)**

**turbo.json**: only root `globalEnv` (already known to orchestrator); **no per-task `env` arrays** in any task (`turbo.json` is 525 bytes, single file; no app-level `turbo.json` exists — find found none under `apps/` or `packages/`).

**Next `env` key**: not used in any `next.config.ts`; env reaches the client purely via `NEXT_PUBLIC_*` inlining.

**`NEXT_PUBLIC_*` names actually consumed** (grep across `.ts/.tsx/.mjs`):
- `apps/web-main`: `NEXT_PUBLIC_API_URL` (8 sites), `NEXT_PUBLIC_BOOKING_ENABLED` (2), `NEXT_PUBLIC_API_DIRECT` (2), `NEXT_PUBLIC_APP_MAIN_URL` (1).
- `apps/web-admin`: `NEXT_PUBLIC_API_URL` (4), `NEXT_PUBLIC_API_DIRECT` (2), `NEXT_PUBLIC_ADMIN_MOVED_TO` (2).
- `apps/landing`: none.
- `packages/api-client/src/nav-config.ts`: `NEXT_PUBLIC_APP_MAIN_URL` with fallback `isProd ? 'https://app.safehaven-upllyft.com' : 'http://localhost:3000'`; exports `MERGED_PREFIX` (`/community /screening /booking /resources /cases /clinic /clinic-portal`) and `APP_URLS`.
- Server-only (per `docs/vercel-deployment-guide.md` lines 55-63): `SERVER_AUTH_TIMEOUT_MS` (web-main root layout streams `/auth/me`), optional `API_INTERNAL_URL`.
- Mobile: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WEB_URL`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (`apps/mobile/lib/constants.ts`). Note `lib/constants.ts` line 25 hard-codes a Google web client ID as fallback.

Pattern: browser hits same-origin `/api/*`, Next rewrites to `NEXT_PUBLIC_API_URL` (`apps/*/next.config.ts`); `NEXT_PUBLIC_API_DIRECT` **(inferred from name + 2 usages)** switches the client to call the API origin directly instead of the proxy.

---

## 6. Deployment

### Vercel (`apps/*/vercel.json`)

Seven product apps share one shape — `apps/web-main/vercel.json` (identical in web-admin, web-booking, web-cases, web-community, web-resources, web-screening with the filter changed):

```json
{
  "buildCommand": "cd ../.. && pnpm turbo build --filter=@upllyft/web-main",
  "installCommand": "cd ../.. && pnpm install",
  "outputDirectory": ".next",
  "framework": "nextjs"
}
```

`apps/landing/vercel.json` differs (no `installCommand`, filter is the bare directory name, `turbo run`):

```json
{
  "buildCommand": "cd ../.. && pnpm turbo run build --filter=landing",
  "outputDirectory": ".next",
  "framework": "nextjs"
}
```

**(inferred)** `--filter=landing` does not match the package name `@upllyft/landing` (`apps/landing/package.json`); turbo accepts directory filters only as paths like `./apps/landing`, so this likely builds nothing or errors — a scaffolder should use the full package name.

Vercel project root directory is each `apps/<app>` folder (`docs/vercel-deployment-guide.md` step 4.1: "Root directory? → ./ (current, which is apps/web-main)"); `cd ../..` climbs to the monorepo root.

### Docker (API)

- **`apps/api/Dockerfile.txt`** — note the `.txt` extension; there is **no file named `Dockerfile`** anywhere (find `Dockerfile*` → only this). The Railway guide says `apps/api/Dockerfile` and `railway.toml`; **neither exists** (find `railway.*`, `nixpacks.toml`, `Procfile`, `fly.toml`, `render.yaml`, `docker-compose*` → none). **(inferred: Railway is configured via dashboard / Railpack autodetect, or the Dockerfile was renamed to disable it; 12 `railway/code-change-*` bot branches in `git branch -r` show Railway's GitHub integration is active.)**

`apps/api/Dockerfile.txt` quoted in full:

```dockerfile
FROM node:20-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    pkg-config \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    chromium \
    libnss3 \
    libfreetype6 \
    libharfbuzz0b \
    ca-certificates \
    fonts-freefont-ttf \
    fonts-noto-color-emoji \
    openssl \
    && rm -rf /var/lib/apt/lists/*

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV NODE_ENV=production

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json ./
COPY apps/api/package.json ./apps/api/
COPY packages/types/package.json ./packages/types/
COPY packages/config/package.json ./packages/config/
COPY packages/ui/package.json ./packages/ui/
COPY packages/api-client/package.json ./packages/api-client/

RUN corepack enable && corepack prepare pnpm@10.23.0 --activate
#RUN pnpm install --frozen-lockfile
RUN pnpm install --no-frozen-lockfile

COPY apps/api ./apps/api
COPY packages ./packages

RUN chmod +x apps/api/entrypoint.sh

RUN cd apps/api && npx prisma generate
RUN pnpm --filter @upllyft/api build
RUN ls -la apps/api/dist/ && echo "✅ Build output found"

EXPOSE ${PORT:-3001}
#path to update prisma database
CMD ["apps/api/entrypoint.sh"]
```

Single-stage (not multi-stage, contrary to the Railway guide's "Multi-stage Docker build" table), native deps for `canvas`/`bcrypt`/chromium, `--no-frozen-lockfile` (frozen is commented out).

`apps/api/entrypoint.sh`: `set -e`; a **schema-drift guard** that extracts the 20-char Supabase project ref from `DATABASE_URL` (pooler 6543) and `DIRECT_URL` (direct 5432) after stripping the password and `exit 1`s if they differ; then `npx prisma db push --skip-generate` (NOT `migrate deploy`, although `package.json` `start:prod` uses `prisma migrate deploy`) and `node dist/main.js`.

Root `.dockerignore` quoted in full:

```
# ── Dependencies (reinstalled in Docker) ──
node_modules
.pnpm-store

# ── Build outputs (rebuilt in Docker) ──
dist
.next
.turbo
out

# ── Git ──
.git
.gitignore

# ── Environment files (secrets set via Railway dashboard) ──
.env
.env.*
!.env.example

# ── IDE / OS ──
.vscode
.idea
*.swp
*.swo
.DS_Store

# ── Testing ──
coverage

# ── Frontend apps (not needed for API deployment) ──
apps/web-main
apps/landing
apps/mobile

# ── Shared packages (required by Dockerfile COPY steps) ──
!packages
!packages/**

# ── Documentation & misc ──
*.md
!apps/api/src/**/*.md
docs
public
*.log
*.sql
dev_backup.sql
schema.prisma-bk
schema.prisma.corrupted
schema.prisma_mainbkup
lambda-debug.js
deploy-api.yml
Clinic Mgmt
```

(Note: the six retired `apps/web-*` dirs are not excluded, so they enter the Docker build context **(inferred)**.)

### Deployment guides (`docs/`)

**`docs/vercel-deployment-guide.md`** (250 lines) — summary:
1. Topology: 7 Next frontends, each its own Vercel project (`upllyft-web-main`, `-web-admin`, `-web-booking`, `-web-cases`, `-web-community`, `-web-resources`, `-web-screening`), root directory = `apps/<app>`, linked via `vercel link` from each app dir.
2. Backend lives on Railway; every project gets one env var `NEXT_PUBLIC_API_URL` = the Railway API URL (pattern `*.up.railway.app`).
3. web-main additionally sets `SERVER_AUTH_TIMEOUT_MS=1500` (server-streamed `/auth/me`, "lower to 1000 once the API and database are in the same region") and optional `API_INTERNAL_URL`.
4. Build: `vercel --prod` uses `apps/*/vercel.json` (`cd ../.. && pnpm turbo build --filter=<pkg>`).
5. Domains (pattern, not to reuse): `app.`, `admin.`, `booking.`, `community.`, `resources.`, `screening.` under `safehaven-upllyft.com`; web-cases had none. DNS via Cloudflare CNAME → `cname.vercel-dns.com`, **DNS-only (grey cloud)** because Vercel manages SSL.
6. CI/CD: Vercel Git integration auto-deploys all projects on push to `main`; "No GitHub Actions workflow needed".
7. Verify: `https://<project>.vercel.app/api/health` → `{"status":"ok"}` proxied from Railway.
8. Troubleshooting: CORS must allow `\.vercel\.app$` in API `main.ts`; 502 = missing `NEXT_PUBLIC_API_URL`.

**`docs/railway-deployment-guide.md`** (229 lines) — summary:
1. Topology: single Railway service for `apps/api` (NestJS, WebSockets, cron), deployed from the GitHub repo with Root Directory empty (repo root) so the monorepo is in the build context.
2. Claims build config comes from `railway.toml` pointing at `apps/api/Dockerfile` — **both files absent in the repo today** (see above).
3. Env set in Railway dashboard: `NODE_ENV`, `PORT=3001`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `SESSION_SECRET`, `SENDGRID_API_KEY`, `STRIPE_SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_KEY`, `FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_CLIENT_ID/SECRET/CALLBACK_URL` (names differ slightly from `apps/api/.env.example`, e.g. `GOOGLE_CALLBACK_URL` vs `GOOGLE_AUTH_CALLBACK_URL`).
4. Auto-deploy on push to `main`; health check `/health` (90 s timeout mentioned); zero-downtime swap; one-click rollback; optional PR previews.
5. Custom domain pattern `api.<domain>` via CNAME to the Railway service host; free SSL.
6. Optional Railway Postgres; cost estimate $5-30/month.
7. Frontend socket.io must use `wss://` to the Railway URL, namespace `/messaging`.
8. Commit `fix(api): Brevo HTTP API email provider (Railway blocks SMTP)` (git log) records that Railway blocks outbound SMTP.

**`docs/aws-fargate-deployment-guide.md`** (775 lines) — summary (an alternative/aspirational plan; no AWS infra files exist in the repo):
1. Topology: ALB (443/80, WebSocket sticky sessions, idle timeout) → ECS Fargate tasks (NestJS, auto-scaled 1→N on CPU) → RDS Postgres; S3 for files; optional CloudFront; CloudWatch logs `/ecs/upllyft-api`.
2. Region `ap-south-1`; ECR repo `upllyft-api`; cluster `upllyft-cluster`; service `upllyft-api-service`; task family `upllyft-api`.
3. Task size 0.5 vCPU / 1 GB; container port 3001; health check `wget --spider http://localhost:3001/health`.
4. Secrets (`DATABASE_URL`, `JWT_SECRET`, `SESSION_SECRET`, `SENDGRID_API_KEY`, `STRIPE_SECRET_KEY`, `SUPABASE_*`, `FIREBASE_*`) via Secrets Manager / SSM, never in the task definition.
5. Proposes a **multi-stage** Dockerfile (build stage with native toolchain; slim runtime with system Chromium) and a `.dockerignore`.
6. CI: proposed `.github/workflows/deploy-ecs.yml` on push to `main` with paths `apps/api/**`, `packages/**`; `aws-actions/amazon-ecr-login@v2`, build/push `:sha` and `:latest`, update task def, deploy service. Not present in repo.
7. Domain pattern `api.<domain>` via ACM cert + CNAME/Alias to the ALB.
8. Cost ≈ $69/month (Fargate $15, ALB $18, NAT $32, ECR $1, CW $3); ≈ $35 with VPC endpoints instead of NAT.

### Actual deployment topology (consolidated)

- Frontends: Vercel, one project per Next app, Git auto-deploy from `main` (`docs/vercel-deployment-guide.md`). After the hub merge only `web-main` (and `landing`) matter; retired subdomains 308 to hub prefixes via `apps/web-main/next.config.ts` `LEGACY_HOSTS`.
- API: Railway, Docker-ish build from repo root, `prisma db push` on boot (`apps/api/entrypoint.sh`), Railway bot commits on `railway/code-change-*` branches (`git branch -r`).
- DB: Supabase Postgres (pooler + direct URLs; `entrypoint.sh` comments; `DATABASE_URL`/`DIRECT_URL`), region `eu-north-1` per `PERFORMANCE_AUDIT.md` header.
- Mobile: Expo EAS (`apps/mobile/eas.json` profiles `development`/`preview`/`production`).
- GitHub Actions: CI only (`.github/workflows/ci.yml`); no deploy workflows.

---

## 7. apps/landing

`apps/landing/package.json` — `@upllyft/landing` v0.1.0, private. Scripts: `dev: next dev --port 3008`, `build: next build`, `start`, `lint: eslint`, `type-check: tsc --noEmit`, `clean: rm -rf .next .turbo`.

Dependencies: `next 16.1.6`, `react`/`react-dom 19.2.3`, `@react-three/fiber ^8.0.0`, `@react-three/drei ^9.0.0`, `@react-three/postprocessing ^2.0.0`, `three ^0.175.0`, `framer-motion ^12.34.2`, `@radix-ui/react-accordion ^1.2.0`, `@radix-ui/react-dialog ^1.1.0`, `class-variance-authority ^0.7.0`, `clsx ^2.1.0`, `tailwind-merge ^3.0.0`, `next-themes ^0.4.0`, `react-intersection-observer ^9.14.0`. Dev: `@tailwindcss/postcss ^4`, `tailwindcss ^4`, `eslint ^9`, `eslint-config-next 16.1.6`, `typescript ^5`, `@types/three ^0.175.0`, `@types/node ^20`, `@types/react(-dom) ^19`.

Structure (find depth 2): `app/{layout.tsx, page.tsx, globals.css, api/waitlist/route.ts}`, `components/sections/{Nav, Hero, TrustBar, ProblemStatement, Vision, HowItWorks, Personas, Partnerships, WaitlistCTA, Footer}.tsx`, `components/three/{HeroCanvas, GlobeCanvas, NeuralNetCanvas}.tsx`, `components/ui/{Badge, Button, Card, ErrorBoundary, ScrollReveal, Tag}.tsx`, `lib/utils.ts`, `types/three-fiber.d.ts`, `eslint.config.mjs`, `next.config.ts`, `postcss.config.mjs`, `tsconfig.json`, `vercel.json`. **No `src/`, no `public/`.** 26 TS/TSX files, 1,811 LOC.

What it is: a single-page marketing site ("Upllyft — AI-Powered Therapy Platform for Neurodivergent Children", `app/layout.tsx` metadata, OG url `https://upllyft.com`) with three React-Three-Fiber canvases and a waitlist form. `app/api/waitlist/route.ts` persists sign-ups to a local `waitlist-data.json` via `fs/promises` **(inferred: ephemeral on Vercel — writes are lost between invocations)**.

Styling: Tailwind v4 via `@import "tailwindcss"` + `@theme` tokens in `app/globals.css` (brand violet `#6B3FA0`, teal `#00B5AD`, gold `#E8A838`, midnight `#0D0D1A`, persona colours; fonts Playfair Display + DM Sans via `next/font/google` in `layout.tsx`). **Does not share `@upllyft/ui`, `@upllyft/config`, or any workspace package** (`transpilePackages: []`; grep for `@upllyft` in landing source hits only a `partnerships@upllyft.com` mailto). It has its own tiny ui kit in `components/ui`. Port 3008 (`package.json`, CLAUDE.md line 16).

Origin: `upllyft-landing-claude-code-prompt.md` at repo root is the 532-line Claude Code prompt that generated this app.

---

## 8. apps/mobile

`apps/mobile/package.json` — `@upllyft/mobile` v1.0.0, `main: expo-router/entry`. Scripts: `start`/`dev: expo start`, `android`, `ios`, `web`, `lint: expo lint`, `reset-project`. **No `build` or `type-check` script** (so turbo `build`/`type-check` skip it).

Versions: `expo ~54.0.32` (resolved 54.0.33), `react-native 0.81.5`, `react 19.1.0`, `expo-router ~6.0.22`, `@react-navigation/native ^7.1.8` + `bottom-tabs ^7.4.0`, `react-native-reanimated ~4.1.1`, `react-native-worklets 0.5.1`, `react-native-gesture-handler ~2.28.0`, `react-native-screens ~4.16.0`, `react-native-safe-area-context ~5.6.0`, `react-native-web ~0.21.0`, `axios ^1.13.4`, `socket.io-client ^4.8.3`, `react-hook-form ^7.71.1` + `@hookform/resolvers ^5.2.2`, `zod ^4.3.6`, Expo modules: `auth-session`, `secure-store`, `local-authentication`, `notifications`, `device`, `crypto`, `web-browser`, `linking`, `image`, `linear-gradient`, `haptics`, `font`, `splash-screen`, `status-bar`, `symbols`, `system-ui`, `constants`, `@expo/vector-icons`. Dev: `eslint ^9.25.0`, `eslint-config-expo ~10.0.0`, `typescript ~5.9.2`, `@types/react ~19.1.0`.

**No NativeWind / Tailwind** (grep `nativewind|tailwind` in `apps/mobile/package.json` → none; no `tailwind.config.*`/`global.css`). Styling is plain RN `StyleSheet` with a `COLORS` object.

`app.json`: name "Upllyft", slug `upllyft`, version 1.1.0, scheme `upllyft`, `newArchEnabled: true`, iOS bundle `com.upllyft.app` (Face ID usage string, `NSAllowsArbitraryLoads: true`), Android package `com.upllyft.app` (edge-to-edge), web `output: static`, plugins `expo-router` + `expo-splash-screen`, experiments `typedRoutes` + `reactCompiler`. `eas.json`: CLI `>= 12.0.0`, profiles `development` (dev client, internal), `preview` (internal), `production`.

Structure (find depth 2): `app/_layout.tsx`, `app/index.tsx`, `app/(auth)/{login,signup}.tsx`, `app/(main)/_layout.tsx` with route groups `(home)` (index, crisis, events, event-detail, notifications, search, resources/[id]), `(community)` (index, [id], communities, community-detail, create, ask-question, questions, question-detail, user-profile), `(marketplace)` (index, [id], book, bookings, booking-detail), `(tools)` (index, ai-chat, ai-tool, assessment, assessment-report), `(profile)` (index, account, edit, settings, billing, pricing, privacy, availability, bookmarks, notification-settings, therapist-dashboard); `components/` (FormInput, GoogleSignInButton, GradientButton, LegalAcceptance, themed-text/view, haptic-tab, parallax-scroll-view, `community/`, `onboarding/`, `resources/`, `ui/`); `constants/theme.ts`; `contexts/{auth-context,notification-context}.tsx`; `hooks/use-*.ts` (19 hooks: posts, bookings, assessments, ai-chat, push-notifications, resource-journey, …); `lib/api.ts`, `lib/api/*.ts` (21 domain modules: ai, assessments, banner-ads, bookmarks, communities, community, crisis, events, home, marketplace, notifications, profile, push-notifications, questions, resource-journey, resources, search, settings, therapist-dashboard, tools, users), `lib/types/*.ts` (11), `lib/{auth-store,constants,journey,onboarding-screens,push-notifications,socket,utils}.ts`; `scripts/reset-project.js`; `DELIVERY.md`, `README.md` (stock create-expo-app text), `.env.example`. 11,649 LOC (all .ts/.tsx).

**Authentication** (`lib/api.ts`, `lib/auth-store.ts`, `contexts/auth-context.tsx`): an axios instance at `${EXPO_PUBLIC_API_URL}/api` (timeout 15 s) with a request interceptor adding `Authorization: Bearer <accessToken>` and a response interceptor that on 401 queues concurrent requests, POSTs `/api/auth/refresh` with `{ refreshToken }`, stores the new pair, replays the queue, and on failure clears tokens and `router.replace('/(auth)/login')`. Tokens live in `expo-secure-store` under `upllyft_access_token` / `upllyft_refresh_token` plus `upllyft_biometric_enabled` (Face ID via `expo-local-authentication`). Google OAuth via `expo-auth-session` with callback `upllyft://callback` and client IDs from `EXPO_PUBLIC_GOOGLE_*` (`lib/constants.ts`). Push tokens registered through `hooks/use-push-notifications.ts`. Roles mirror the API: `USER | THERAPIST | EDUCATOR | ORGANIZATION | ADMIN | MODERATOR` (`contexts/auth-context.tsx`).

**Sharing with web**: **none at package level.** Mobile does not depend on `@upllyft/types`, `@upllyft/api-client` or `@upllyft/ui` (`apps/mobile/package.json`; `apps/api/scripts/check-journey-domain-parity.mjs` header: "the API and the mobile app cannot import @upllyft/types"). Types are hand-duplicated in `lib/types/`. Design tokens are also independent: `lib/constants.ts` `COLORS` (mint `#3ECFB4`, teal `#0D9488`, tealDark `#0F766E`, text `#1A1A2E`, …) echo the web teal but are not imported from it; `constants/theme.ts` is the untouched Expo template (`tintColorLight '#0a7ea4'`). Deep links to the web hub use `EXPO_PUBLIC_WEB_URL`. `DELIVERY.md` ("SafeHaven Mobile — Feature Delivery Plan") tracks phased replacement of mock screens with live API data. `.dockerignore` excludes `apps/mobile` from the API image.

Takeaway for the B2B decision: a mobile app here is a **standalone Expo Router app with its own axios+SecureStore auth, its own types and its own colours, talking to the same NestJS JWT/refresh endpoints**; the only cross-cutting guard is a parity script in the API (section 10).

---

## 9. Retired apps

CLAUDE.md line 40: the six former standalone apps "were retired in the cutover. Their directories are still tracked and are still pnpm workspace members (`apps/*`), so `pnpm dev`, `pnpm build` and the CI `pnpm type-check` gate all still run them. Do not build features in them." Each still has `vercel.json`, `.env.example` (`NEXT_PUBLIC_API_URL`), full `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `tsconfig.json`.

| Dir | Package name | Port | `build` / `type-check` scripts | TS/TSX files in `src/` | LOC (`find src -name '*.ts*' \| xargs wc -l`) |
|---|---|---|---|---|---|
| apps/web-admin | `@upllyft/web-admin` | 3007 | yes / yes | 33 | 9,065 |
| apps/web-booking | `@upllyft/web-booking` | 3004 | yes / yes | 48 | 11,009 |
| apps/web-cases | `@upllyft/web-cases` | 3006 | yes / yes | 121 | 20,947 |
| apps/web-community | `@upllyft/web-community` | 3002 | yes / yes | 50 | 11,369 |
| apps/web-resources | `@upllyft/web-resources` | 3005 | yes / yes | 21 | 5,181 |
| apps/web-screening | `@upllyft/web-screening` | 3003 | yes / yes | 30 | 7,157 |
| *(for scale)* apps/web-main (hub) | `@upllyft/web-main` | 3000 | yes / yes | 469 | 103,670 |

Sources: `apps/*/package.json` (name, `dev` port, scripts); LOC via find/wc. Total retired dead weight ≈ 64.7k LOC, 303 files, each still consuming `@upllyft/ui`, `@upllyft/api-client`, `@upllyft/types` (`apps/web-*/package.json`), and each still deployable to Vercel. Scaffolder note: **do not carry these over**; the hub pattern (`src/app/<prefix>/`, `@/<prefix>/...` imports, nested `layout.tsx`, `*Shell` client guards — CLAUDE.md line 40) is what replaced them.

---

## 10. Scripts & automation

### `apps/api/scripts/*.mjs` (5 files)

| Script | Purpose (from header comment) | Wired where |
|---|---|---|
| `check-no-child-clinicid.mjs` | Guard: fail on any NEW read/write of deprecated `Child.clinicId` outside an allow-listed baseline, so the additive tenancy migration (`docs/tenancy-and-multi-setting-model.md`) cannot stall half-done. "NOT optional." | `check:tenancy` → `type-check` (`apps/api/package.json`) → CI blocking gate |
| `check-capability-parity.mjs` | Guard: the API's `src/common/facility-capabilities.ts` mirror must equal the map in `packages/types` (API cannot import `@upllyft/types` at runtime). | same |
| `check-journey-domain-parity.mjs` | Guard: `JOURNEY_DOMAINS` arrays exist three times (types, API, mobile) and must stay identical. | same |
| `generate-faq-seed.mjs` | Generates `src/faq/faq-seed.ts` from `docs/faq-content.md` (Help Center content; `## Category <!-- slug AUDIENCE -->` format). Manual. | run by hand |
| `make-library-bucket-private.mjs` | One-off: flip the Supabase `library-resources` bucket private after the signed-URL API is live. | run by hand |

`apps/api/package.json`: `"check:tenancy": "node scripts/check-no-child-clinicid.mjs && node scripts/check-capability-parity.mjs && node scripts/check-journey-domain-parity.mjs"` and `"type-check": "pnpm check:tenancy && tsc --noEmit"` — i.e. the parity guards ride the CI type-check gate. Pattern worth copying: **plain-Node `.mjs` guard scripts chained into `type-check`, no extra tooling.**

### Root-level tooling scripts
None. No `scripts/` directory at root (`ls scripts` → not found). Root `package.json` has only turbo passthrough scripts (already read by orchestrator). `apps/mobile/scripts/reset-project.js` is the stock Expo template script.

### `docs/superpowers/specs/`
One file: `docs/superpowers/specs/2026-10-07-resources-journey-design.md` — a design spec ("Resources Journey — design", goal, "Decisions (agreed in brainstorming)" table, data model, …) produced by the **superpowers** Claude Code plugin's brainstorming → spec → plan workflow (skill names `superpowers:brainstorming`, `superpowers:writing-plans` exist in this environment; the folder convention `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md` is that plugin's default). Spec-driven-development artefact; no `docs/superpowers/plans/` exists.

### `Clinic Mgmt/` (root, 18 markdown files)
Product/feature specs for the clinic-management module, numbered: `00-OVERVIEW.md`, `01-ADMIN-SCAFFOLD.md`, `02-PATIENT-DIRECTORY.md`, `03-THERAPIST-DIRECTORY.md`, `04-TRACKING-BOARD.md`, `05-SOAP-NOTES.md`, `06-INTAKE-AUTOMATION.md`, `07-OUTCOME-SNAPSHOT.md`, then phase-2 features `F8_CONSENT_FORMS.md`, `F9_CREDENTIALS.md`, `F10_INVOICES.md`, `F11_REVENUE_DASHBOARD.md`, `F12_MESSAGING.md`, `F13_SCORE_TRENDS.md`, `F14_MIRA_SCRIBE.md`, `F15_PUSH_NOTIFICATIONS.md`, `F16_PDPL_REVIEW.md`, `PHASE_2_OVERVIEW.md`. Excluded from the Docker context (`.dockerignore` last line). Directory name has a space.

### `public/` (root)
Three brand assets only: `public/logo.png`, `public/Mira.png`, `public/Upllyft_favicon.ico`. Not served by any app (apps have their own `public/` or none); excluded by `.dockerignore`. **(inferred: leftover from a pre-monorepo single app.)**

### Stray root markdown files
- `ONEVOICE_SSO_INTEGRATION.md` (456 lines): "OneVoice → Upllyft SSO Integration Guide", status "Live in production", last verified 2026-04-13, audience OneVoice engineering — documents Upllyft's implemented JWT-handoff SSO endpoint (`ONEVOICE_SSO_PUBLIC_KEY`, `ONEVOICE_ERROR_REDIRECT_URL` in `apps/api/.env.example`).
- `OneVoice-SSO-Integration.md` (160 lines): earlier/shorter overview of the same OneVoice ↔ Upllyft short-lived-JWT SSO design (duplicate, different casing).
- `UPLLYFT_INTEGRATION.md` (273 lines): the partner-supplied (OneVoice) SSO specification that the above was implemented against.
- `PERFORMANCE_AUDIT.md` (577 lines): 2026-09-20 read-only performance audit of all frontends, packages and API with measured numbers; its §7e (hub merge / subdomain cutover) and §7h (server-streamed auth) are cited in code comments (`apps/web-main/next.config.ts`, `packages/api-client/src/nav-config.ts`, `docs/vercel-deployment-guide.md`).
- `upllyft-landing-claude-code-prompt.md` (532 lines): the Claude Code prompt used to generate `apps/landing`.

### `.claude/`, `.serena/`, `.vscode/`
None present in the repo (ls → "No such file or directory"); `.vscode` and `.idea` are ignored by `.dockerignore`. `.github/` contains exactly one file: `.github/workflows/ci.yml` (no PR template, CODEOWNERS, dependabot).

---

## 11. Git conventions

Data: 453 commits on `main`, 2026-02-07 → 2026-12-18; 102 merge commits; 70 remote branches (`git rev-list --count HEAD`, `git log --merges`, `git branch -r`). Authors (`git log --format='%an' | sort | uniq -c`): `pocProjectWorkspace` 185 + `pocprojectworkspace` 158 (same account, two casings), `usampanthan` 84, `AITeamTocumulus` 14, `railway-app[bot]` 12.

**Commit message style — Conventional Commits, consistently.** Type histogram over all subjects: `feat:` 113, `fix:` 109, `chore:` 18, `perf:` 12, `docs:` 9, `ci:` 3, `build:` 2. Scopes are optional and domain-oriented rather than package-oriented: `api` 38, `clinic` 17, `web` 14, `org-admin` 12, `org` 11, `booking` 9, `cases` 8, `nursery` 7, `legal` 7, `web-main` 6, `hub` 6, `seed` 5, `screening` 5, `auth` 5, `therapist` 4, `tenancy`/`resources`/`orgs`/`nav`/`clinic-ui` 3 each. Subjects are lower-case imperative sentences, often long and descriptive, e.g. (`git log --format='%s'`):

```
fix(auth): forgot-password form sends the captcha the API requires
feat: build the three endpoints the UI called but the API never had
ci: raise Node heap for type-check (was OOM, exit 134)
feat(orgs): organisation onboarding journey (API)
docs(claude): note retired web-* apps still run in CI; only the API has tests
feat(api): Brevo HTTP API email provider (Railway blocks SMTP)
```

Bodies are prose paragraphs explaining the why (sample: the forgot-password fix body explains the 400 and the new captcha flow). **277 of 453 commits carry a `Co-Authored-By: Claude … <noreply@anthropic.com>` trailer** (Opus 4.8 1M: 93, Opus 5.5: 50, Opus 4.6: 45, Opus 4.6 1M: 37, Fable 5.1: 28, …) — AI-pair-programmed repo.

**Branch naming**: `feat/<kebab>` 23, `fix/<kebab>` 23, `railway/code-change-<id>` 12 (Railway bot), `feature/` 2, `perf/` 1 (`perf/phase-1`), `hotfix/` 1 (`hotfix/canvas-build-deps`), `backup/` 1 (`backup/2026-09-20-pre-perf-changes`), plus un-prefixed `main`, `main-bk-06-04-2026`, `main-bk-26-march`, `LambdaServerless`, `serverless-deploy`, `worktree-tranche1-uat-fixes`, `hardening/tier2-security`. Long-lived feature branches are periodically synced with `Merge branch 'main' into feat/...` / `Merge remote-tracking branch 'origin/main' into ...` (10 such merges).

**PR merge style: merge commits, not squash.** Every PR lands as `Merge pull request #NN from pocProjectWorkspace/<branch>` (92 numbered PRs; `git log --merges --oneline`), with the branch's individual commits preserved. Only 9 non-merge subjects end in `(#NN)`, so squash-merge was used rarely if ever. Average scope over the last 100 non-merge commits: **13.4 files changed per commit** — large, feature-sized commits (one PR is often one or two commits).

**Licence**: no `LICENSE*` file at root or in any package; no `"license"` field in root, app or package `package.json` (grep). All packages are `"private": true`. → **All rights reserved by default (inferred).**
