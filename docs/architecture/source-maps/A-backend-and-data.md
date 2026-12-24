# Phase 1 / A — Upllyft backend (`apps/api`) and data model, as inputs for the B2B sibling

Source: `C:/Users/UdayaSampanthan/Projects/upllyft-parent` (read-only). All paths below are relative to that root unless absolute. Every claim cites a file; anything not read directly is marked **(inferred)**.

Repo-level facts taken as given (from `CLAUDE.md`): Node 20.11.0, pnpm@10.23.0, turbo ^2.8.3, NestJS 11 on Express, Prisma 6, Socket.IO, `Role` enum, opt-in `JwtAuthGuard`, tenancy via `Child` + `ChildAffiliation`, facility types `CLINIC|NURSERY|SCHOOL`.

---

## 1. `apps/api/package.json`, tsconfig, nest-cli, jest, eslint, prettier

**Package name:** `@upllyft/api`, version `0.0.1` (`apps/api/package.json`).

### Scripts (all, verbatim from `apps/api/package.json`)

| Script | Command |
|---|---|
| `dev` | `nest start --watch` |
| `build` | `node --max-old-space-size=4096 node_modules/@nestjs/cli/bin/nest.js build` |
| `format` | `prettier --write "src/**/*.ts" "test/**/*.ts"` |
| `start` | `nest start` |
| `start:dev` | `nest start --watch` |
| `start:debug` | `nest start --debug --watch` |
| `start:prod` | `prisma migrate deploy --schema=prisma/schema.prisma && node dist/main` |
| `prisma:migrate:deploy` | `prisma migrate deploy --schema=prisma/schema.prisma` |
| `lint` / `lint:fix` | `eslint "{src,apps,libs,test}/**/*.ts"` (`--fix`) |
| `check:tenancy` | `node scripts/check-no-child-clinicid.mjs && node scripts/check-capability-parity.mjs && node scripts/check-journey-domain-parity.mjs` |
| `type-check` | `pnpm check:tenancy && tsc --noEmit` |
| `test` / `test:watch` / `test:cov` | `jest` / `jest --watch` / `jest --coverage` |
| `test:debug` | `node --inspect-brk -r tsconfig-paths/register -r ts-node/register node_modules/.bin/jest --runInBand` |
| `test:e2e` | `jest --config ./test/jest-e2e.json` |
| `db:seed` | `tsx prisma/seed.ts` |
| `db:seed:events` / `db:seed:qa` / `db:seed:crisis` | `tsx prisma/seed-questions-events.ts` / `tsx prisma/seeds/seed-questions-answers.ts` / `tsx prisma/seeds/crisis-resources.seed.ts` |
| `db:import:csv` | `tsx prisma/seeds/import-crisis-resources-csv.ts` |
| `prisma:generate` / `prisma:migrate` / `prisma:studio` | `prisma generate|migrate dev|studio --schema=prisma/schema.prisma` |
| `db:seed:cases` / `db:seed:clinical` / `db:seed:demo` / `db:seed:org` / `db:seed:org:content` / `db:seed:nursery-demo` | `tsx prisma/seeds/seed-{dr-meena-cases,clinical-templates,demo,org,org-content,nursery-demo}.ts` |
| `db:seed:all` | `pnpm db:seed && pnpm db:seed:events && pnpm db:seed:qa && pnpm db:seed:crisis` |

### Key dependency specifiers (`apps/api/package.json`)

| Area | Package → spec |
|---|---|
| Nest core | `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` → `^11.1.6` |
| Nest extras | `@nestjs/config` `^4.0.2`; `@nestjs/jwt` `^11.0.0`; `@nestjs/passport` `^11.0.5`; `@nestjs/swagger` `^11.2.0`; `@nestjs/throttler` `^5.2.0`; `@nestjs/cache-manager` `^2.3.0`; `@nestjs/schedule` `^6.0.1`; `@nestjs/event-emitter` `^3.0.1`; `@nestjs/websockets` + `@nestjs/platform-socket.io` `^11.1.9`; `@nestjs/axios` `^4.0.1`; `@nestjs/mapped-types` `^2.1.0` |
| Prisma | `@prisma/client` `^6.18.0` (dev: `prisma` `^6.18.0`) |
| Auth | `passport` `^0.7.0`; `passport-jwt` `^4.0.1`; `passport-local` `^1.0.0`; `passport-google-oauth20` `^2.0.0`; `jsonwebtoken` `^9.0.2`; `bcrypt` `^6.0.0` **and** `bcryptjs` `^3.0.2`; `express-session` `^1.18.2`; `cookie-parser` `^1.4.7`; `google-auth-library` `^10.5.0` |
| Validation | `class-validator` `^0.14.2`; `class-transformer` `^0.5.1`. **No `zod`** in the API (zod is frontend-only per `CLAUDE.md`). |
| Cache / Redis | `cache-manager` `^5.0.0`; `cache-manager-redis-store` `^3.0.1`; `redis` `^4.7.1`; `@socket.io/redis-adapter` `^8.3.0` |
| Realtime | `socket.io` `^4.8.1` |
| HTTP middleware | `express` `^4.18.2`; `compression` `^1.8.1`; `helmet` `^8.1.0` (declared; **not applied in `main.ts`**); `multer` `^2.0.2` |
| Integrations | `stripe` `^20.2.0`; `@supabase/supabase-js` `^2.85.0`; `openai` `^5.19.1`; `@anthropic-ai/sdk` `^0.72.1`; `firebase-admin` `^13.6.0`; `mailersend` `^2.6.0`; `@sendgrid/mail` `^8.1.6`; `@aws-sdk/client-ses` `^3.962.0`; `nodemailer` `^7.0.10`; `docusign-esign` `^8.6.0`; `googleapis` `^170.1.0` |
| Logging | `winston` `^3.19.0`; `nest-winston` `^1.10.2`; `winston-cloudwatch` `^6.3.0`; `@aws-sdk/client-cloudwatch-logs` `^3.965.0` |
| Oddities | `@fastify/cookie|session|static` and dev `fastify ^5.7.4` are declared although the app is Express (`CLAUDE.md`: "NOT Fastify"); `@radix-ui/react-select`, `@radix-ui/react-tabs`, `class-variance-authority` declared in an API package |
| Test | `jest` `^29.7.0`; `ts-jest` `^29.4.11`; `@nestjs/testing` `^11.1.6`; `supertest` `^7.2.2`; `@types/jest` `^29.5.14` |
| Tooling | `typescript` `^5.9.2`; `eslint` `^9.17.0`; `typescript-eslint` `^8.19.0`; `@eslint/js` `^9.17.0`; `eslint-config-prettier` `^9.1.0`; `eslint-plugin-prettier` `^5.2.1`; `prettier` `^3.4.2`; `@nestjs/cli` `^11.0.10`; `@nestjs/schematics` `^11.0.7`; `ts-node` `^10.9.2`; `tsx` `^4.7.0`; `ts-loader` `^9.5.4`; `@types/node` `^24.3.1`; `@types/express` `^5.0.3` |

### Config files (quoted in full where short)

`apps/api/tsconfig.json`:
```json
{ "compilerOptions": { "jsx": "react", "module": "nodenext", "moduleResolution": "nodenext",
  "resolvePackageJsonExports": true, "esModuleInterop": true, "isolatedModules": true,
  "declaration": true, "removeComments": true, "emitDecoratorMetadata": true,
  "experimentalDecorators": true, "allowSyntheticDefaultImports": true, "target": "ES2023",
  "sourceMap": true, "outDir": "./dist", "baseUrl": "./", "incremental": true, "skipLibCheck": true,
  "strictNullChecks": true, "forceConsistentCasingInFileNames": true, "noImplicitAny": false,
  "strictBindCallApply": false, "noFallthroughCasesInSwitch": false } }
```
Note: **not `strict: true`** — only `strictNullChecks`; `noImplicitAny: false`.

`apps/api/tsconfig.build.json`: `{ "extends": "./tsconfig.json", "include": ["src"], "exclude": ["node_modules","test","dist","**/*spec.ts","src/mainbk.ts"] }`

`apps/api/nest-cli.json`: `sourceRoot: "src"`, `compilerOptions.deleteOutDir: true`, assets copied: `**/*.json`, `assessments/dto/Report Generation Rules/**/*.md`, `worksheets/templates/**/*` (all `watchAssets: true`).

`apps/api/jest.config.js` (unit):
```js
module.exports = { moduleFileExtensions: ['js','json','ts'], rootDir: 'src', testEnvironment: 'node',
  testRegex: '.*\.spec\.ts$', transform: { '^.+\.(t|j)s$': ['ts-jest', { isolatedModules: true }] },
  transformIgnorePatterns: ['/node_modules/\.pnpm/(?!uuid@)'] };
```
`apps/api/test/jest-e2e.json` (e2e): `rootDir: ".."`, `testRegex: "test/.*\\.e2e-spec\\.ts$"`, same ts-jest transform, `testTimeout: 120000`, `maxWorkers: 1`.

`apps/api/eslint.config.mjs` (flat config): `eslint.configs.recommended` + `tseslint.configs.recommendedTypeChecked` + `eslint-plugin-prettier/recommended`; `sourceType: 'commonjs'`, `parserOptions.projectService: true`, node+jest globals; rules: `@typescript-eslint/no-explicit-any: off`, `no-floating-promises: warn`, `no-unsafe-argument: warn`; ignores itself.

`apps/api/.prettierrc`: `{ "singleQuote": true, "trailingComma": "all" }`

Also present at `apps/api/` (`ls -a`): `.env.example`, `.npmrc`, `Dockerfile.txt` (note the `.txt`), `entrypoint.sh`, `README.md`, loose scripts `check-db.ts`, `check-therapist.ts`, `generate-embeddings.ts`, `dev_backup.sql`, `migration-to-prod.sql`, `schema.prisma-bk`, stray files `findstr`, `pnpm`, `rmdir` (Windows shell artefacts). `scripts/`: `check-capability-parity.mjs`, `check-journey-domain-parity.mjs`, `check-no-child-clinicid.mjs`, `generate-faq-seed.mjs`, `make-library-bucket-private.mjs`.

---

## 2. `src/` layout and two representative feature modules

### Top-level folders (85 directories + `main.ts`, `app.module.ts`, `app.controller.ts`, `app.service.ts`, `app.controller.spec.ts`) — `ls apps/api/src`

| Group | Folders |
|---|---|
| Platform / core | `admin`, `auth`, `common`, `config`, `prisma`, `middleware`, `types`, `users`, `profile`, `onboarding`, `people-onboarding`, `legal`, `audit`, `retention`, `search`, `notification`, `fcm-token`, `email`, `captcha`, `verification`, `tasks`, `faq` |
| Tenancy / B2B | `organizations`, `facilities`, `nursery`, `clinic`, `clinic-intake`, `clinic-orchestration`, `clinic-outcomes`, `clinic-patients`, `clinic-portal`, `clinic-safety`, `clinic-therapists`, `clinic-tracking`, `child-claims`, `consent`, `billing`, `invoice`, `payer` |
| Clinical / cases | `cases`, `case-audit`, `case-billing`, `case-consents`, `case-documents`, `case-escalation`, `case-sessions`, `case-triage`, `care-plans`, `care-waitlist`, `clinical-records`, `clinical-templates`, `ieps`, `milestone-plans`, `assessments`, `assessment-reviews`, `developmental-reviews`, `observations`, `concerns`, `support-plans`, `handover`, `insights`, `public-intake` |
| Community / content | `posts`, `comments`, `votes`, `bookmarks`, `feeds`, `community`, `events`, `questions`, `answers`, `moments`, `banner-ads`, `resources`, `library-resources`, `my-library`, `resource-journey`, `crisis`, `providers`, `messaging` |
| AI | `ai`, `agents`, `mira`, `worksheets` |
| Marketplace | `marketplace/{admin,booking,clinic,common,disputes,matching,notifications,organization,packages,payment,rating,shortlist,therapist}` (`ls apps/api/src/marketplace`) |

97 `*.controller.ts` files; 29 use `@ApiTags`, 8 files use `@ApiBearerAuth` (grep counts). Swagger annotation is partial.

### Module shape A — `src/organizations` (`find src/organizations`)
```
organizations.module.ts        imports [EmailModule]; providers [OrganizationsService, OrgLifecycleService]; exports [OrganizationsService]
organizations.controller.ts    @Controller('organizations') — 60+ routes, guards applied per route (see §7)
organizations.service.ts       2436 lines, ~50 public methods
org-lifecycle.service.ts       341 lines — the onboarding state machine (see §7)
org-lifecycle.service.spec.ts
dto/{bulk-invite,invite-member,org-lifecycle,update-organization}.dto.ts
```
Conventions observed: controller methods take `@Request() req: any` and pass `req.user.id` to the service; services take `(slug, userId, ...)` and do their own membership assertion (e.g. `loadForOrgAdmin` in `org-lifecycle.service.ts:264-279`). Several routes still take `@Body() body: any` or inline object types (`organizations.controller.ts:230, 316, 439, 451`) — DTO discipline is uneven. `PrismaService` is **not** in `providers` (comment in `organizations.module.ts`: "PrismaService comes from the global PrismaModule (one client, one pool)").

### Module shape B — `src/facilities` (`find src/facilities`)
```
facilities.module.ts           imports [PrismaModule]; controllers [FacilitiesController]; providers/exports [FacilitiesService]
facilities.controller.ts       @ApiTags('facilities') @Controller('facilities') @UseGuards(JwtAuthGuard) at class level
facilities.service.ts          622 lines
dto/facilities.dto.ts          CreateFacilityDto, OnboardNurseryDto, UpdateFacilityDto, CreateRoomDto, UpdateRoomDto,
                               AddFacilityMemberDto, UpdateFacilityMemberDto
```
Conventions: class-level `JwtAuthGuard`; `RolesGuard` + `@Roles(...)` only on the two create routes; everything else authorised inside the service via `assertFacilityMember()` (`src/common/facility-scope.ts:41`). Header comment: "AUTHORITY COMES FROM MEMBERSHIP, NOT FROM `User.role`" (`facilities.controller.ts:28-36`). DTOs use `class-validator` (`@IsString @IsNotEmpty @MaxLength(120)`, `@IsEnum(FacilityType)` with the Prisma enum imported from `@prisma/client`), definite-assignment `!:` style, and **no Swagger decorators** on these DTOs (only `@ApiOperation` on 3 routes).

### DTO validation and Swagger conventions (general)
- Global `ValidationPipe({ whitelist: true, transform: true, transformOptions: { enableImplicitConversion: true } })` (`src/main.ts:162-170`). No `forbidNonWhitelisted`, so unknown fields are silently stripped.
- DTOs are `class-validator` classes; where Swagger is used it is `@ApiProperty` / `@ApiPropertyOptional` with `example` / `description` / `enum` (`src/organizations/dto/org-lifecycle.dto.ts`, `update-organization.dto.ts`).
- No `entity/` files; Prisma types are used directly. `@nestjs/mapped-types` is declared but `PartialType` was not seen in sampled DTOs.
- No shared pagination DTO/helper exists (`grep PaginationDto|paginate(` → no hits in `src`).

---

## 3. `main.ts` bootstrap (`apps/api/src/main.ts`)

| Concern | Lines | Quote / behaviour |
|---|---|---|
| Logger levels | 18-20 | `NestFactory.create(AppModule, { logger: ['error','warn','log','debug'] })` |
| Global filter | 23-24 | `app.useGlobalFilters(new AllExceptionsFilter(httpAdapterHost))` |
| Port | 27 | `const port = configService.get<number>('PORT', 3001)` |
| Prod secret gates | 32-47 | `process.exit(1)` if `SESSION_SECRET` missing in production; same for `JWT_SECRET` / `JWT_REFRESH_SECRET` |
| Global prefix | 50-52 | `app.setGlobalPrefix('api', { exclude: ['health', ''] })` |
| Socket.IO Redis | 57-68 | `RedisIoAdapter` when `resolveRedisUrl()` returns a URL; else log "REDIS_URL / REDIS_HOST not set; Socket.IO and throttler stay in-process (single replica only)" |
| Compression | 72-81 | `compression({ threshold: 1024, filter: ... })` excluding `text/event-stream` |
| Cookies | 84 | `app.use(cookieParser(sessionSecret))` |
| Session | 90-106 | `express-session` `name: 'session'`, `resave:false`, `saveUninitialized:false`, cookie `maxAge: 24h, httpOnly, secure: prod, sameSite: prod ? 'none' : 'lax'`; **mounted only on** `SESSION_PATHS = ['/api/auth', '/api/captcha']` |
| Passport | 110-131 | `passport.initialize()` globally; `passport.session()` only on session paths; identity serialize/deserialize |
| Body limits | 118-123 | `LARGE_BODY_PATHS = ['/api/crisis', '/api/admin']` → `json({ limit: '10mb' })`; then global `json({ limit: '1mb' })` and `urlencoded({ extended: true, limit: '1mb' })` |
| Trust proxy | 135 | `(app.getHttpAdapter().getInstance() as any).set('trust proxy', 1)` |
| CORS | 141-158 | `origin: [/\.upllyft\.com$/, /\.safehaven-upllyft\.com$/, 'http://localhost:3000', 'http://localhost:3008', ...extraOrigins]` from `CORS_EXTRA_ORIGINS` (comma list); `credentials: true`; methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`; `allowedHeaders: ['Content-Type','Authorization','Cookie','X-Requested-With']`; `exposedHeaders: ['Set-Cookie']` |
| Validation | 162-170 | see §2 |
| Health | 174-179 | `app.getHttpAdapter().get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }))` — root path, no dependency checks |
| Swagger | 182-203 | `new DocumentBuilder().setTitle('Upllyft API').setDescription('Upllyft Platform API').setVersion('1.0').addBearerAuth().addTag(...)`; `SwaggerModule.setup('api/docs', app, document, { swaggerOptions: { persistAuthorization: true } })` |
| Listen | 213-219 | `await app.listen(port, '0.0.0.0')`; `app.enableShutdownHooks()` is called *after* listen |
| Not present | — | `helmet` never applied; no `enableVersioning`; no global interceptors here (the `LoggingInterceptor` is an `APP_INTERCEPTOR` in `app.module.ts:301-304`) |

---

## 4. Auth (`apps/api/src/auth`)

### Files (`find src/auth`)
`auth.module.ts`, `auth.controller.ts` (536 lines), `auth.service.ts` (1500 lines), `decorators/{current-user,roles}.decorators.ts` (+ `index.ts`), `dto/{change-password,forgot-password,login,refresh-token,register,reset-password,update-profile,verify-reset-token}.dto.ts`, `guards/{google-auth,jwt-auth,local-auth,optional-jwt-auth,roles,verified}.guard.ts` + a duplicate `guards/roles.decorator.ts`, `strategies/{google,jwt,local}.strategy.ts`, `sso/onevoice-sso.{controller,service}.ts`.

### Strategies
- **JWT** (`strategies/jwt.strategy.ts`): `ExtractJwt.fromAuthHeaderAsBearerToken()`, `ignoreExpiration: false`, `secretOrKey: JWT_SECRET` (constructor throws if unset, lines 9-16). `validate()` returns the `req.user` shape (lines 32-40):
  ```ts
  return { id: payload.sub, userId: payload.sub, email: payload.email, role: payload.role,
           verificationStatus: payload.verificationStatus,
           clinicId: payload.clinicId ?? null, organizationId: payload.organizationId ?? null };
  ```
  Comment (29-31): "clinicId/organizationId are signed into the token by AuthService.generateTokens. They MUST be propagated: tenant-scoped services read req.user.clinicId".
- **Local** (`strategies/local.strategy.ts`), **Google** (`strategies/google.strategy.ts`, `passport-google-oauth20`), **OneVoice SSO** (`sso/onevoice-sso.*`; env `ONEVOICE_SSO_PUBLIC_KEY`, `ONEVOICE_ERROR_REDIRECT_URL` in `.env.example`). There is **no refresh strategy**: refresh is `jwtService.verify` with the refresh secret (`auth.service.ts:354-399`).

### Guards and decorators
- `JwtAuthGuard extends AuthGuard('jwt')` (`guards/jwt-auth.guard.ts`).
- `OptionalJwtAuthGuard` — never throws; `req.user` is `null` when unauthenticated (`guards/optional-jwt-auth.guard.ts`).
- `RolesGuard` (`guards/roles.guard.ts:11-29`): reads `ROLES_KEY`; `if (user?.role === 'SUPERADMIN') return true;` else `requiredRoles.some(role => user.role === role)`.
- `Roles = (...roles: Role[]) => SetMetadata('roles', roles)` (`decorators/roles.decorators.ts`); `CurrentUser` returns `request.user` (`decorators/current-user.decorator.ts`).
- `VerifiedGuard` — 403 unless `user.verificationStatus === VERIFIED` (`guards/verified.guard.ts`).
- `ClinicAdminGuard` (`src/common/clinic-admin.ts:73-100`) — ownership-based: ADMIN/SUPERADMIN pass; otherwise requires an ACTIVE `FacilityMember` with role in `FACILITY_ADMIN_ROLES = ['OWNER','ADMIN']` on a CLINIC facility (or legacy `Clinic.adminId`); stamps `req.managedClinic`.
- `TenantGuard` (`src/common/guards/tenant.guard.ts`) reads an `'isPublic'` metadata key that no decorator sets (grep shows no `@Public`); role-based sanity check only.

### Token issuance (`auth.service.ts`)
- `AuthModule` registers `JwtModule` with `expiresIn: JWT_EXPIRES_IN` default `'15m'`, and `PassportModule.register({ defaultStrategy: 'jwt', session: true })` (`auth.module.ts:28-38`).
- **Payload type** (`generateTokens`, lines 679-697):
  ```ts
  private generateTokens(user: { id: string; email: string; role: Role; verificationStatus: VerificationStatus;
    name?: string; avatar?: string; bio?: string; clinicId?: string | null; organizationId?: string | null }) {
    const payload = { sub: user.id, email: user.email, role: user.role,
      verificationStatus: user.verificationStatus,
      ...(user.clinicId && { clinicId: user.clinicId }),
      ...(user.organizationId && { organizationId: user.organizationId }) };
  ```
- Access token: `JWT_SECRET`, `expiresIn: JWT_EXPIRES_IN ?? '15m'`; refresh token: same payload, `JWT_REFRESH_SECRET`, `expiresIn: JWT_REFRESH_EXPIRES_IN ?? '7d'` (lines 699-707). Two other paths hard-code `'15m'` / `'7d'` (lines 381-392, 555-570); refresh verification falls back to `JWT_SECRET` when `JWT_REFRESH_SECRET` is unset (lines 358-359).
- Response: `{ accessToken, refreshToken, user: { id, email, name, role, verificationStatus, avatar, bio } }` (lines 709-720).
- **Cookies:** the API does **not** set auth cookies. `auth.controller.ts:488-489`: "Frontend-set tokens (upllyft_access_token / upllyft_refresh_token)". The API sets only the `session` cookie (OAuth/captcha) and a `captcha_token` cookie (`auth.controller.ts:27, 362`). `upllyft_access_token` / `upllyft_refresh_token` are owned by the web client (`CLAUDE.md` §Frontend; `src/proxy.ts` reads them).
- **Tenant claims** (`resolveTenantClaims`, lines 314-352): SUPERADMIN → `{ clinicId: null, organizationId: null }`; else first ACTIVE `facilityMember` (ordered `createdAt asc`) → `clinicId = membership.facilityId`, `organizationId = facility.organizationId`. Comment: "Facility.id === Clinic.id (the backfill preserved ids), so the claim is still named clinicId... Rename to facilityId once Clinic is dropped." and "A user may staff several sites of a group; the token carries one."
- Refresh re-derives tenant claims from the DB rather than copying the old payload (lines 372-378) and returns the **same** refresh token (line 398) — no rotation.
- `resolveClinicScope(user)` (`src/common/tenant-scope.ts:26-38`): SUPERADMIN → `null` (platform-wide); no `clinicId` → `ForbiddenException('Your account is not associated with a clinic...')`; else `clinicId`. Fail-closed. Used by `billing`, `clinic-outcomes`, `clinic-patients`, `clinic-therapists` controllers (grep).

### `/api/auth/*` endpoints (`auth.controller.ts`, `@Controller('auth')`)
| Method & path | Guard / throttle |
|---|---|
| `POST /auth/register` | public (captcha) |
| `POST /auth/login` | `@Throttle({ default: { limit: 5, ttl: 60000 } })` |
| `GET /auth/google`, `GET /auth/google/callback` | `GoogleAuthGuard` (session) |
| `POST /auth/google/mobile` | public |
| `POST /auth/refresh` | `@Throttle 10/60s` |
| `GET /auth/profile`, `GET /auth/me`, `PUT /auth/profile`, `POST /auth/change-password` | `JwtAuthGuard` |
| `GET /auth/captcha/generate`, `POST /auth/forgot-password` (3/60s), `POST /auth/reset-password` (5/60s), `POST /auth/verify-reset-token`, `POST /auth/logout` | public |
| `POST /auth/revoke-token`, `POST /auth/logout-all` | `JwtAuthGuard` |

**`/auth/me` shape** (`getProfile`, `auth.service.ts:592-637`): the full Prisma `User` row minus `password`, with `include: { organizationMemberships: { include: { organization: true } }, therapistProfile: { include: { clinic: true } }, adminOfClinic: true }`, plus `avatar` (= `image`), `ssoSource`, and `clinic` (= `adminOfClinic` for ADMIN, `therapistProfile.clinic` for THERAPIST, else `null`). **No `facilityMemberships`** in `/auth/me`; the facility world is reached via `GET /facilities`.

---

## 5. `src/common` (`find src/common`)

| Path | What it is |
|---|---|
| `filters/all-exceptions.filter.ts` | `@Catch()` global filter (shape below) |
| `guards/tenant.guard.ts` | role-based tenant sanity guard (§4) |
| `clinic-admin.ts` | `ClinicAdminGuard`, `managedClinicFor()`, `isClinicAdmin()`, `syncPracticeCompliance()`, `practiceComplianceFor()` |
| `tenant-scope.ts` | `TenantActor { id, role, clinicId?, organizationId? }`, `resolveClinicScope()` |
| `facility-scope.ts` | `FacilityActor`, `FACILITY_ADMIN_ROLES`, `assertFacilityMember(prisma, actor, facilityId, roles?)` (SUPERADMIN gets a synthetic OWNER membership; non-members get **404 not 403** to avoid facility enumeration, lines 13-15, 63-64), `facilitiesVisibleTo(actor)` |
| `facility-capabilities.ts` | mirror of `packages/types/src/facility.ts`; `FACILITY_CAPABILITIES`, `facilityCan()`, `scopeAtLeast()`, `scopeAllowedFor()`, `authorityValidFor()`, `defaultScopeFor()` (table in §6) |
| `child-scope.ts` (209 lines) | `childInFacility()`, `childOnRoster()`, `therapistInFacility()`, `sessionInFacility()`, `attachChildToFacility()` — Prisma `where` builders over `ChildAffiliation`; `null` facilityId = SUPERADMIN platform-wide |
| `consent.ts`, `parent-contact.ts`, `credentials.ts` (+spec) | consent ceiling (`assertScopeWithinCeiling`), guardian contact helpers, credential file helpers |
| `encryption/encryption.service.ts` | app-layer encryption (Emirates ID / passport per `schema.prisma:1434`) |
| `logging/` | `LoggingModule` (`@Global`), `AppLoggerService` (winston console + optional `winston-cloudwatch`), `LoggingInterceptor` (adds `x-correlation-id`, logs user id/role, per-category `LOG_ENABLE_*` toggles), `pii-masker.ts`, `log.decorator.ts`, `logging.config.ts`, own `.env.example` + `README.md` |
| `redis/` | `redis.config.ts` (`resolveRedisUrl` from `REDIS_URL` or `REDIS_HOST/PORT/PASSWORD`; `connectWithTimeout` 5 s), `redis-io.adapter.ts`, `redis-throttler.storage.ts`, `redis.spec.ts` |
| `storage/` | `StorageModule`, `StorageService` (Supabase; `uploadPublic`, `uploadPrivate`, `signedUrl`, `signedUrls`, lazy `ensureBucket`), `file-type.ts` (+spec) |
| `system-settings/` | `@Controller('admin/settings')` GET/PATCH, `@Roles(ADMIN)`; `UpdateSystemSettingsDto` (site, AI, security, content, notification toggles) persisted in `PlatformSettings.systemSettings Json` |
| `validators/supabase-url-validator.ts` | custom validator |

**Absent:** pagination helpers, response-envelope interceptor (`CLAUDE.md`: "There is no response interceptor any more"), `@Public()` decorator, env-schema validation.

### Error response shape (`filters/all-exceptions.filter.ts:47-53`)
```ts
const responseBody = { statusCode: httpStatus, timestamp: new Date().toISOString(),
  path: httpAdapter.getRequestUrl(request), method: httpAdapter.getRequestMethod(request), message };
```
`message` = the `HttpException` response's `message ?? error ?? exception.message` (class-validator arrays pass through unchanged); non-HttpExceptions (Prisma errors etc.) become `'Internal server error'` / 500 (lines 36-45). 5xx log the stack; 4xx log a `warn` with the body.

---

## 6. Prisma schema (`apps/api/prisma/schema.prisma`)

**Size:** 6075 lines, **174 models**, **134 enums** (`wc -l`, `grep -c "^model "`, `grep -c "^enum "`). (`CLAUDE.md` says ~5.6k; it has grown.)

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"  url = env("DATABASE_URL")  directUrl = env("DIRECT_URL") }
```
(lines 1-9). `User.embedding_vector Unsupported("vector")?` (line 39) is why `migrate dev` cannot run (`CLAUDE.md`).

### Enums relevant to orgs / facilities / roles / membership

| Enum (line) | Values |
|---|---|
| `Role` (2542) | `USER, THERAPIST, EDUCATOR, ORGANIZATION, ADMIN, SUPERADMIN, MODERATOR, BILLING` |
| `VerificationStatus` (2553) | `PENDING, VERIFIED, REJECTED` |
| `OrgKind` (4817) | `CLINIC_GROUP, NURSERY_GROUP, SCHOOL_GROUP, NGO, PLATFORM` |
| `OrgLifecycleStatus` (1559) | `INVITED, SETTING_UP, IN_REVIEW, ACTIVE, SUSPENDED` |
| `OrganizationRole` (2729) | `ADMIN, MEMBER` |
| `OrganizationStatus` (2734) — *member* status | `PENDING, ACTIVE, REJECTED, SUSPENDED, DEACTIVATED, INVITED, AWAITING_REVIEW` |
| `OrganizationInviteStatus` (2744) | `PENDING, ACCEPTED, EXPIRED, CANCELLED` |
| `FacilityType` (4825) | `CLINIC, NURSERY, SCHOOL` |
| `FacilityRole` (4853) | `OWNER, ADMIN, CLINICAL_LEAD, THERAPIST, INCLUSION_LEAD, KEYWORKER, RECEPTION, BILLING` |
| `MemberStatus` (2641) — FacilityMember + CommunityMember | `PENDING, ACTIVE, SUSPENDED, BANNED, LEFT` |
| `FacilityComplianceStatus` (4087) | `DRAFT, IN_REVIEW, ACTIVE, SUSPENDED` |
| `LicenseAuthority` (4067) | `DHA, DOH, MOHAP, KHDA, ADEK, MOE, OTHER` (UAE) |
| `Emirate` (4077) | `ABU_DHABI, DUBAI, SHARJAH, AJMAN, UMM_AL_QUWAIN, RAS_AL_KHAIMAH, FUJAIRAH` |
| `AffiliationType` (4831) | `PATIENT, ENROLLED` |
| `AffiliationStatus` (4836) | `PENDING_CONSENT, ACTIVE, ENDED` |
| `DataScope` (4846, ordered least→most) | `OBSERVATIONS_ONLY, SCREENING_SHARED, CLINICAL_SUMMARY, FULL_CLINICAL` |
| `ChildClaimStatus` (5075) | `PENDING, ACCEPTED, DISPUTED, EXPIRED, REVOKED` |
| `ClinicRole` (4193) | `THERAPIST, CLINICAL_LEAD, MEDICAL_DIRECTOR, CARE_COORDINATOR` |
| `ClinicStatus` (4330) — child's clinical status | `INTAKE, ACTIVE, ON_HOLD, DISCHARGED` |
| `InvitationStatus` (2649) — community/WhatsApp | `PENDING, SENT, ACCEPTED, EXPIRED, CANCELLED` |
| `OrgType` (2619) — crisis providers, **not** `Organization` | `NATIONAL_HELPLINE, NGO, HOSPITAL, EMERGENCY_SERVICE, SUPPORT_GROUP` |
| `TherapistApprovalStatus` (2851), `PricingControl` (2858) | used by `TherapistOrganizationLink` |

### Tenancy / B2B models (fields abbreviated; relations in *italics*)

**`User`** (11-216): `id cuid, email @unique, name?, password?, role Role @default(USER), emailVerified?, image?, bio?, isEmailVerified, verificationStatus @default(PENDING), stripeCustomerId? @unique (58), resetPasswordToken? @unique, ssoSource?, embedding Float[], embedding_vector vector?, organization String? (free text), licenseNumber?, specialization[], ...`. *rel:* `organizationMemberships OrganizationMember[]`, `sentOrganizationInvites`, `adminOfClinic Clinic?` (1:1 via `Clinic.adminId @unique`), `facilityMemberships FacilityMember[]`, `aiSubscription?`, `fcmTokens`, `deviceTokens`, `auditLogs`, many clinical relations. Indexes: `role`, `verificationStatus`, `[state, city]`, `preferredLanguage`, `updatedAt`.

**`Organization`** (1495-1557) — comment: "`Organization` is the ACCOUNT (who signs, who is billed)": `id, name, slug @unique, description?, logo?, banner?, website?, region?, primaryColor?/secondaryColor?/accentColor?, commissionPercentage?, kind OrgKind @default(CLINIC_GROUP), status OrgLifecycleStatus @default(ACTIVE), setupSubmittedAt?, activatedAt?, activatedById?, reviewNote?, contactEmail?, contactPhone?, address?, city?, registrationNumber?`. *rel:* `communities, events, invitations OrganizationInvitation[], platformInvitations, members OrganizationMember[], bookingPackages, bookings, marketplaceSettings?, sessionTypes, therapistLinks, resources OrgResource[], cases, iepTemplates, clinicalTemplates, clinics Clinic[], facilities Facility[], libraryResources, targetedLibraryResources`. Indexes `slug, kind, status`. No `@@map` (table `"Organization"`, see migration SQL).

**`OrganizationMember`** (1586): `userId, organizationId, role OrganizationRole @default(MEMBER), status OrganizationStatus @default(ACTIVE), memberType?, branch?, joinedAt?`; `@@unique([userId, organizationId])`.

**`OrganizationInvitation`** (1606): `email, organizationId, role, name?, branch?, note?, memberType?, token @unique, status OrganizationInviteStatus @default(PENDING), invitedById, expiresAt, acceptedAt?`; `@@unique([email, organizationId])`.

**`OrgResource`** (1568): org-uploaded documents (`title, description?, fileUrl, fileType?, fileSize?, category?, uploadedById`).

**`Clinic`** (4748-4815, `@@map("clinics")`) — legacy clinical tenant: `name, logoUrl?, bannerUrl?, colours, address?, licenseNo?, phone?, email?, country?, city?, description?, website?, rating?, totalReviews, specializations[], isPublic @default(true), licenseAuthority?, emirate?, complianceStatus @default(DRAFT), complianceReviewedAt?/By?, ehrSystemName?, nabidhFacilityCode?, organizationId?, adminId @unique`. *rel:* `organization?, admin User, therapists TherapistProfile[], bookings, cases, children Child[], invoices, consentTemplates, leads, pathwayTemplates, ehrExports, shortlistedBy`.

**`Facility`** (4869-4924, `@@map("facilities")`) — "A typed site where children are seen. Generalises `Clinic`... `organizationId` is REQUIRED... there is no `adminId @unique`": `organizationId, type FacilityType, name, slug @unique, licenseNo?, licenseAuthority?, emirate?, complianceStatus @default(DRAFT), complianceReviewedAt?/By?, logoUrl?, primaryColor?, address?, phone?, email?, migratedFromClinicId? @unique, parentChangeWindowHours @default(24)`. *rel:* `organization (Cascade), members FacilityMember[], rooms Room[], affiliations ChildAffiliation[], consents ChildConsent[], claims ChildClaim[], assessments, observations, concerns, supportPlans, developmentalReviews, handoverRecords, consentTemplates`. Indexes `organizationId, type, complianceStatus`.

**`Room`** (4926, `rooms`): `facilityId, name, ageBandLabel?`; `@@unique([facilityId, name])`; *rel:* `affiliations, staff FacilityMember[] ("RoomStaff")`.

**`FacilityMember`** (4946, `facility_members`) — "Replaces `Clinic.adminId @unique` and `TherapistProfile.clinicId`": `facilityId, userId, role FacilityRole, status MemberStatus @default(ACTIVE)`; `@@unique([userId, facilityId])`, `@@index([facilityId, role])`; *rel:* `rooms, keyworkerFor ChildAffiliation[]`.

**`Child`** (1360-1457, `children`): `profileId → UserProfile (required), firstName, lastName?, dateOfBirth, gender, ~40 intake fields, clinicStatus ClinicStatus @default(INTAKE), walkinCreatedByAdmin, clinicId? (@deprecated: "Do NOT add new reads of this field; it is dropped in Phase F"), emiratesId?/passportNumber? (encrypted at app layer), identityVerified...`. *rel:* `affiliations ChildAffiliation[], consents ChildConsent[], guardians Guardian[], assessments, cases, observations, concerns, supportPlans, developmentalReviews, handoverRecords, claims, moments, bookings, miraConversations, worksheets, ...`.

**`ChildAffiliation`** (5032-5073, `child_affiliations`) — "THE load-bearing model": `childId, facilityId, type AffiliationType, status AffiliationStatus @default(PENDING_CONSENT), dataScope DataScope @default(OBSERVATIONS_ONLY), startedAt @default(now()), endedAt?, roomId?, keyworkerId? → FacilityMember`; `@@unique([childId, facilityId, startedAt])`, `@@index([facilityId, status])`; *rel:* `consents, claims, observations, concerns, supportPlans, developmentalReviews, handoverRecords`.

**`ChildConsent`** (4980, `child_consents`): `childId, guardianId?, grantedById, facilityId?, affiliationId?, caseId?, type ConsentType, purpose?, recipient?, scope Json?, consentVersionId?, validFrom, validUntil?, revokedAt?, migratedFromCaseConsentId? @unique`.

**`ChildClaim`** (5099): nursery-created placeholder child awaiting a guardian; token stored as SHA-256, single-use, expiring (doc comment 5083-5098); `status ChildClaimStatus`.

**`Guardian`** (3596, `guardians`): `childId, userId?, fullName, relationship GuardianRelationship, hasAuthorityToConsent, isPrimaryContact, isEmergencyContact, phone?, email?, accessLevel GuardianAccessLevel @default(VIEW_ONLY)`.

**`UserProfile`** (1326, `user_profiles`): parent profile; `onboardingCompleted, onboardingStep, onboardingData Json?, completenessScore, preferredLanguage @default("en")`; *rel:* `children Child[]`.

**`TherapistProfile`** (1830): `userId @unique, stripeAccountId? @unique, stripeOnboardingComplete, credentialStatus, licenseAuthority?, canDiagnose, scopeOfPractice[], directoryOnly, ...` (+ legacy `clinicId` link referenced by `clinic-admin.ts` comments).

**`TherapistOrganizationLink`** (1912, `therapist_organization_links`): `therapistId, organizationId, status TherapistApprovalStatus, canWorkMultiple, organizationPercentage 40 / therapistPercentage 60, pricingControl`; `@@unique([therapistId, organizationId])`.

**`PlatformInvitation`** (5885, `platform_invitations`): `email, name?, organizationId?, token @unique, status String @default("PENDING"), invitedById, expiresAt, acceptedAt?, acceptedUserId?, sentCount, lastSentAt`.

**`EmailOutbox`** (5911, `email_outbox`): `toEmail, toName?, subject, html?, text?, tags[], idempotencyKey? @unique, status "QUEUED|SENDING|SENT|FAILED", attempts, lastError?, sendAfter, claimedAt?, sentAt?`.

**Subscription / billing:** there is **no org-level Subscription model**. `AiSubscription` (906) is per-user Stripe (`userId @unique, stripeSubscriptionId @unique, status, currentPeriodEnd, planId`) + `AiUsage`; `User.stripeCustomerId`; `TherapistProfile.stripeAccountId` (Connect); `Invoice` (4644, `invoices`) is per session (`sessionId @unique, bookingId?, patientId, therapistId, amount Decimal, currency "AED", status InvoiceStatus, stripePaymentId?, payerType @default(SELF_PAY), clinicId?`); `MarketplaceSettings` (2261, `marketplace_settings`) per org (`commission defaults 40/60, bufferMinutes 15, advanceBookingDays 90, minimumNoticeHours 12, enablePackages, enableQuestionnaires`); payer side `CaseBilling`, `InsurancePolicy`, `PreAuthorization`; `Organization.commissionPercentage?`. **(inferred)** B2B seat/plan subscription would be new tables.

**`PlatformSettings`** (2281, `platform_settings`): `platformCommissionPercentage 15, escrowHoldHours 2, stripePlatformAccountId?, enableMarketplace, parentOnboardingEnabled, therapistOnboardingEnabled, systemSettings Json?`.

**`AuditLog`** (4730, `audit_logs`): `userId, resourceType, resourceId, action ('READ'|'CREATE'|'UPDATE'|'DELETE'|'EXPORT'), metadata Json?, timestamp`. Also `CaseAuditLog`, `CrisisAuditLog`, `ModerationLog`, `ActivityLog` exist (model list).

**`Notification`** (775): `userId, type, title, message, read, emailedAt?, relatedPostId?, relatedUserId?, senderId?, actionUrl?, metadata Json?, priority "medium", relatedEntityId?/Type?`; indexes incl. `[userId, createdAt desc]`, `[emailedAt, createdAt]`.

**`LegalAcceptance` / `LegalDocumentVersion`** (6024-6075): versioned T&Cs, `edition GLOBAL|IN|AE`, `type TERMS|PRIVACY|CLINIC_AGREEMENT|THERAPIST_AGREEMENT`, `statementHash` / `contentHash`.

**`Case`** (2929): `childId, status CaseStatus, organizationId?, clinicId?, primaryTherapistId, ...` — still keyed to legacy `Clinic`.

### Capability map (`src/common/facility-capabilities.ts:47-81`)
| Type | canCreateCase | canDiagnose | canWriteClinicalNotes | canScreen | canObserve | canRaiseConcern | canBill | maxDataScope | validAuthorities |
|---|---|---|---|---|---|---|---|---|---|
| CLINIC | yes | yes | yes | yes | yes | yes | yes | FULL_CLINICAL | DHA, DOH, MOHAP, OTHER |
| NURSERY | no | no | no | yes | yes | yes | no | CLINICAL_SUMMARY | KHDA, ADEK, MOE, OTHER |
| SCHOOL | no | no | no | yes | yes | yes | no | CLINICAL_SUMMARY | KHDA, ADEK, MOE, OTHER |

`defaultScopeFor(type)` = `FULL_CLINICAL` for CLINIC else `OBSERVATIONS_ONLY` (line 121-123). Design doc `docs/tenancy-and-multi-setting-model.md` §0 "Decision (locked)": "There is one child record. Every party ... holds a scoped, consented, time-bounded *lens* onto it... B2C and B2B are two go-to-market motions over **one** model, not two architectures."

### Migrations approach
`prisma/migrations/` holds 74 entries: 54 timestamped folders (`20251211072051_add_organization_to_events` → `20261217120000_system_settings`), ~17 loose `.sql` files applied by hand (`care_journey_*.sql`, `add_performance_indexes.sql`, `enable_pgvector.sql`, ...), `create-indexes.js`, `migration_lock.toml`, `package.json` (`ls prisma/migrations`). Per `CLAUDE.md`: `prisma migrate dev` is broken (pgvector + history gap at `20260203000000_add_onboarding_settings`), fresh DBs use `db push`, shared DBs get hand-written idempotent SQL applied via `migrate deploy`; `start:prod` runs `migrate deploy`, while `entrypoint.sh` (Docker) runs `prisma db push --skip-generate` after a `DATABASE_URL`/`DIRECT_URL` project-ref guard — **two different production schema paths**. Idempotent style example, `prisma/migrations/20261217090000_org_onboarding_journey/migration.sql`:
```sql
DO $$ BEGIN CREATE TYPE "OrgLifecycleStatus" AS ENUM ('INVITED','SETTING_UP','IN_REVIEW','ACTIVE','SUSPENDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "status" "OrgLifecycleStatus" NOT NULL DEFAULT 'ACTIVE';
-- ... setupSubmittedAt, activatedAt, activatedById, reviewNote, contactEmail, contactPhone, address, city, registrationNumber
CREATE INDEX IF NOT EXISTS "Organization_status_idx" ON "Organization"("status");
```

---

## 7. Organisation onboarding journey and admin console endpoints

Commit `41fc824 feat(orgs): organisation onboarding journey (API)` (merged via PR #87 `feat/org-onboarding-journey`, `git log`). Module: **`src/organizations`**; new `org-lifecycle.service.ts`, `dto/org-lifecycle.dto.ts`, `org-lifecycle.service.spec.ts`, migration `20261217090000_org_onboarding_journey`; `CreateOrganizationDto` and `OrganizationsService.create` removed.

### State machine (`org-lifecycle.service.ts:23-28, 50-54`)
`INVITED → SETTING_UP → IN_REVIEW → ACTIVE (+ SUSPENDED)`
```ts
const TRANSITIONS: Record<OrgReviewAction, { from: OrgLifecycleStatus[]; to: OrgLifecycleStatus }> = {
  ACTIVATE:   { from: ['IN_REVIEW', 'SETTING_UP'], to: 'ACTIVE' },
  SEND_BACK:  { from: ['IN_REVIEW'], to: 'SETTING_UP' },
  SUSPEND:    { from: ['ACTIVE'], to: 'SUSPENDED' },
  REACTIVATE: { from: ['SUSPENDED'], to: 'ACTIVE' } };
```
- `createWithAdmin` (71-112): slugify name, create org `status: 'INVITED'` + `OrganizationInvitation { role: 'ADMIN', token: randomBytes(32).hex, expiresAt: +14d }` (`ADMIN_INVITE_DAYS = 14`), email via `EmailService.sendInvitationEmail`; the platform admin is **not** added as a member.
- `acceptInvitation` (`organizations.service.ts:767-874`): founding admin (`invitation.role === 'ADMIN' && organization.status === 'INVITED'`) joins `ACTIVE` (others `AWAITING_REVIEW`); org → `SETTING_UP`; response carries `nextPath: /org/<slug>/setup`.
- `getSetup` returns `{ id, name, slug, kind, status, reviewNote, setupSubmittedAt, profile{description,logo,website}, contact{region,city,address,contactEmail,contactPhone,registrationNumber}, team{memberCount,pendingInvites}, missing[] }` (190-220).
- `updateSetup` only while `SETTING_UP` (222-242); `submitSetup` requires `description, region (country), city, contactEmail || contactPhone` (`missingForSubmit`, 31-44) → `IN_REVIEW` (244-259).
- `review` applies TRANSITIONS, `SEND_BACK` requires a note, ACTIVATE sets `activatedAt/activatedById`, each decision emails the org's ACTIVE admins (164-186, 290-336).
- `resendAdminInvite` only while `INVITED`; rotates token (114-135).
- Authorisation helper `loadForOrgAdmin`: platform ADMIN/SUPERADMIN or ACTIVE `OrganizationMember.role === 'ADMIN'` (264-279).
- Nursery path: `FacilitiesService.onboardNursery` (`facilities.service.ts:126-196`) rejects `type === 'CLINIC'`, requires the admin to **already have an account**, creates `Organization { kind: ORG_KIND_FOR[type], status: 'SETTING_UP', members: ADMIN ACTIVE }` + `Facility { complianceStatus: 'DRAFT', members: OWNER ACTIVE }` in one transaction.
- Gating (commit message): "assertMember (stats, members, roster), org-wide event creation and library management require an ACTIVE org."

### DTOs (`dto/org-lifecycle.dto.ts`)
`AdminCreateOrganizationDto { name (≤120), description? (≤2000), kind? OrgKind (default CLINIC_GROUP), adminEmail @IsEmail, adminName? }`; `ReviewOrganizationDto { action @IsIn(['ACTIVATE','SEND_BACK','SUSPEND','REACTIVATE']), note? (≤2000) }`; `UpdateOrgSetupDto { description?, website?, region? (country), city?, address?, contactEmail?, contactPhone?, registrationNumber? }`. Other DTOs: `InviteMemberDto { email, role: string, name?, branch?, note?, memberType? }`, `UpdateOrganizationDto { name?, description?, website?, logo?, banner?, primaryColor?/secondaryColor?/accentColor? (hex regex) }`.

### Endpoints — `/api/organizations` (`organizations.controller.ts`)
| Method path | Guard / roles |
|---|---|
| `POST /organizations` | Jwt + Roles(ADMIN) — create INVITED + invite admin |
| `GET /organizations` | Jwt + Roles(ADMIN) — `adminList()` with `status`, `admin`, `pendingAdminInvite` |
| `POST /organizations/admin/:id/review` | Jwt + Roles(ADMIN) |
| `POST /organizations/admin/:id/resend-invite` | Jwt + Roles(ADMIN) |
| `GET /organizations/my`, `GET /organizations/invitations/my` | Jwt |
| `GET /organizations/invitations/verify/:token` | public |
| `POST /organizations/invitations/accept`, `.../decline` | Jwt |
| `GET /organizations/:slug/setup`, `PATCH .../setup`, `POST .../setup/submit` | Jwt (org ADMIN or platform ADMIN) |
| `GET /organizations/:slug`, `GET /:slug/events`, `GET /:slug/communities` | public |
| `GET /:slug/stats`, `POST /:slug/join`, `GET /:slug/members`, `POST /:slug/communities`, `GET|PATCH /:slug/communities/:id`, `GET /:slug/activity`, `GET /:slug/invitations`, `PUT /:slug/members/:memberId`, `POST /:slug/members`, `POST /:slug/invitations/validate-bulk` (xlsx upload), `POST /:slug/invitations/confirm-bulk`, `PATCH /:slug/settings`, `DELETE /organizations/invitations/:id`, `POST /:slug/members/:memberId/{suspend,deactivate,reactivate,approve}`, `GET|POST|DELETE /:slug/members/:memberId/leave[/:exceptionId]`, `GET|PATCH /:slug/members/:memberId/therapist-profile`, `GET|POST /:slug/members/:memberId/credentials`, `PUT /:slug/members/:memberId/{availability,session-types}`, `POST /:slug/asset`, `GET /:slug/therapists`, `GET /:slug/roster`, `GET /:slug/families[/:caseId]`, `POST /:slug/families/:caseId/{assign,grant-access,intake-link,documents}`, `GET /:slug/families/:caseId/documents[/:docId/url]`, `GET /:slug/bookings-calendar?from&to`, `GET /:slug/members/:userId/status` | Jwt only; service-level membership checks |

### Facilities — `/api/facilities` (`facilities.controller.ts`, class-level Jwt)
`POST /facilities` Roles(EDUCATOR, ORGANIZATION, THERAPIST, ADMIN, SUPERADMIN); `POST /facilities/onboard` Roles(ADMIN, SUPERADMIN); `GET /facilities`; `GET|PATCH /facilities/:facilityId`; `GET|POST /facilities/:id/rooms`, `PATCH|DELETE /facilities/:id/rooms/:roomId`; `GET|POST /facilities/:id/members`, `PATCH|DELETE /facilities/:id/members/:memberId`. Nursery roster (`src/nursery/nursery.controller.ts`, `@Controller('facilities/:facilityId/roster')`, Jwt): `GET`, `POST`, `PATCH /:affiliationId`, `POST /:affiliationId/request-screening-consent`, `POST /:affiliationId/resend-claim`, `DELETE /:affiliationId`.

### Admin console — `/api/admin` (`src/admin/admin.controller.ts`, class `@UseGuards(JwtAuthGuard, RolesGuard) @Roles(Role.ADMIN, Role.MODERATOR)`)
`GET admin/stats`, `recent-activity`, `stats/{communities,organizations,engagement,content-moderation,user-growth,system-health,feature-usage}`, `charts/{engagement-trends,user-distribution}`, `analytics`, `users`, `moderation/flagged`, `PATCH moderation/:id`; ADMIN-only: `PATCH users/:id/role`, `PATCH users/:id/ban`, `POST|GET|DELETE therapists/:id/credentials[/:credId[/download]]`, `GET users/:id/data-export`, `DELETE users/:id/data`, `GET clinics`, `GET clinics/review`, `GET clinics/review/counts`, `PATCH clinics/:id/compliance`, `GET clinics/:id`, `POST clinics`, `POST|DELETE clinics/:id/therapists[/:therapistId]`.

Other admin/org surfaces: `admin/clinic` (`ClinicAdminGuard`: `GET`, `PATCH`, `GET|POST therapists`, `PATCH therapists/:id/schedule`, session-types CRUD, pricing — `src/clinic/clinic.controller.ts:56-138`); `clinic/practice` (`GET` Roles(ADMIN, THERAPIST), `POST` Roles(THERAPIST)); `admin/onboarding` (`src/people-onboarding`: `POST therapists`, `GET therapists/template`, `POST therapists/import`, parent-invitations `POST|GET`, `POST .../import`, `POST :id/resend`, `DELETE :id` — Roles(ADMIN)); `organizations/:slug/onboarding/*` (same ops org-scoped, Jwt); `invitations/platform/:token` (public); `admin/onboarding/settings` GET/PUT Roles(ADMIN) + `onboarding/{check,status,complete}` Jwt (`src/onboarding`); `admin/settings` GET/PATCH Roles(ADMIN); `users/me/data` (self export); `billing/revenue[/therapist/:id]` (ClinicAdminGuard), `billing/{subscribe,portal,invoices}` Jwt, `billing/webhook` public; `marketplace/organization/:organizationId/{therapists,session-types,templates[/:id/apply],revenue-split,analytics/{revenue,bookings,therapists}}` Jwt (`src/marketplace/organization/*.controller.ts`).

Observation: **three overlapping org-admin surfaces** coexist — `/organizations/:slug/*` (community/marketplace org, `OrganizationMember`), `/admin/clinic` + `/clinic/practice` (legacy `Clinic.adminId`), `/facilities/*` (new tenancy, `FacilityMember`). Two membership tables with two role enums.

---

## 8. Cross-cutting

- **Config:** `ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../.env'] })` (`src/app.module.ts:140-143`) → `apps/api/.env` then `apps/.env`. `.env.example` variable **names** (`grep -oE "^[A-Z_][A-Z0-9_]*" apps/api/.env.example`): `AI_EMBEDDING_MODEL AI_MAX_COMPLETION_TOKENS AI_MODEL AI_RATE_LIMIT_MAX AI_RATE_LIMIT_TTL AI_TEMPERATURE ALLOWED_FILE_TYPES ANTHROPIC_API_KEY AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SES_FROM_EMAIL AWS_SES_FROM_NAME AWS_SES_REGION BACKEND_URL BREVO_API_KEY BREVO_FROM_EMAIL BREVO_FROM_NAME DATABASE_URL DEMO_SEED_PASSWORD DIRECT_URL EMAIL_DAILY_LIMIT EMAIL_DAILY_RESERVE EMAIL_PROVIDER EMAIL_SEND_DISABLED FRONTEND_URL GOOGLE_AUTH_CALLBACK_URL GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET JWT_EXPIRES_IN JWT_REFRESH_EXPIRES_IN JWT_REFRESH_SECRET JWT_SECRET MAILERSEND_API_KEY MAILERSEND_FROM_EMAIL MAILERSEND_FROM_NAME MAILERSEND_SMTP_HOST MAILERSEND_SMTP_PASS MAILERSEND_SMTP_PORT MAILERSEND_SMTP_USER MAX_FILE_SIZE NEXT_PUBLIC_SUPABASE_URL NODE_ENV ONEVOICE_ERROR_REDIRECT_URL ONEVOICE_SSO_PUBLIC_KEY OPENAI_API_KEY PORT POST_SAVE_TYPE REDIS_HOST REDIS_PASSWORD REDIS_PORT REDIS_URL SENDGRID_API_KEY SENDGRID_FROM_EMAIL SENDGRID_FROM_NAME SESSION_SECRET SMTP_FROM_EMAIL SMTP_FROM_NAME SMTP_HOST SMTP_PASS SMTP_PORT SMTP_USER STRIPE_PUBLISHABLE_KEY STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET SUPABASE_SERVICE_ROLE_KEY THROTTLE_LIMIT THROTTLE_TTL UPLOAD_DEST`. Read by code but absent from `.env.example`: `CORS_EXTRA_ORIGINS` (`main.ts:141`), `LOG_ENABLE_*` (`common/logging/logging.config.ts`), `EMAIL_FROM_ADDRESS` / `EMAIL_FROM_NAME` (`email-provider.factory.ts:203, 224`). No env-schema validation (no Joi/zod in ConfigModule).
- **Logging:** Nest `Logger` + `AppLoggerService` (winston console, optional CloudWatch transport, `common/logging/app-logger.service.ts:41-64`); `LoggingInterceptor` as `APP_INTERCEPTOR` (`app.module.ts:301-304`) adds `x-correlation-id`, logs user id/role, PII masking.
- **Rate limiting:** `ThrottlerModule.forRootAsync` with hard-coded `[{ ttl: 60000, limit: 100 }]`, Redis storage when available (`app.module.ts:147-164`); `ThrottlerGuard` as `APP_GUARD` (`app.module.ts:297-299`); per-route `@Throttle` on auth (only 2 files use `@Throttle` / `SkipThrottle`). `THROTTLE_TTL/LIMIT` env vars exist in `.env.example` but are not read by the module.
- **Health:** `GET /health` → `{ status, timestamp }`, no DB/Redis checks (`main.ts:174-179`). Railway health-check timeout "currently 90s" (`docs/railway-deployment-guide.md:214`).
- **Cron:** `ScheduleModule.forRoot()` + `EventEmitterModule.forRoot()` (`app.module.ts:131-134`). `@Cron` jobs (grep): `email/email-outbox.service.ts` every 5 min; `notification/notification-email.service.ts` digest `30 3 * * *`; `notification/session-reminder.task.ts` hourly; `retention/retention.service.ts` daily midnight; `tasks/credential-expiry.task.ts` 1 AM; `tasks/preauth-expiry.task.ts` 2 AM; `tasks/review-scheduler.task.ts` 3 AM; `tasks/engagement-metrics.task.ts` 5 min / 6 h / midnight; `tasks/velocity-precalc.task.ts` 5 min; marketplace reminders (`*/5`, `*/15`, hourly) and escrow (`*/10`, `*/15`). Multi-replica double-run is guarded only where noted (`emailedAt` claim, `EmailOutbox.claimedAt`).
- **Email abstraction:** `IEmailProvider` + `BaseEmailProvider` (`src/email/interfaces/email-provider.interface.ts`: `name, isConfigured(), initialize(config), send(options), validateOptions(), getHealthStatus()`); providers `sendgrid | ses | mailersend | smtp | brevo` chosen by `EMAIL_PROVIDER` (default `sendgrid`) in `EmailProviderFactory` (`src/email/factory/email-provider.factory.ts:86-101`); misconfiguration does not block boot (lines 73-80). `EmailOutboxService` queue + daily budget (`email-budget.ts`), idempotency (`utils/email-idempotency.service.ts`).
- **Storage abstraction:** `StorageService` over Supabase Storage only (`common/storage/storage.service.ts`), env `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, lazy client; public vs private buckets, 1 h signed URLs. Multer config in `src/config/multer.config.ts`.
- **Feature flags:** none in the API (grep `featureFlag|FEATURE_` → no hits). Platform toggles live in DB: `PlatformSettings.{enableMarketplace,parentOnboardingEnabled,therapistOnboardingEnabled,systemSettings}` via `/admin/settings` and `/admin/onboarding/settings`. Facility behaviour is the capability map, not flags.
- **i18n:** none (grep `i18n|nestjs-i18n` → no hits). Locale exists only as data (`UserProfile.preferredLanguage @default("en")`, `LegalDocumentVersion.edition GLOBAL|IN|AE`, `TherapistProfile.defaultTimezone "Asia/Kolkata"`). Regulatory enums are UAE-specific.
- **Realtime:** Socket.IO via `@nestjs/websockets`, Redis adapter when configured (`main.ts:57-68`, `common/redis/redis-io.adapter.ts`).
- **Caching:** `@nestjs/cache-manager` v5 (ms TTLs), per instance (`CLAUDE.md`).
- **Shared types:** the API cannot import `@upllyft/types`; mirrors are guarded by `scripts/check-*.mjs` inside `type-check` (`package.json`, `CLAUDE.md`).
- **Global providers in `AppModule`** (`app.module.ts:286-305`): `AppService`, `ClinicalInsightsService`, `ConfigService`, four task classes, `APP_GUARD: ThrottlerGuard`, `APP_INTERCEPTOR: LoggingInterceptor`. No global auth guard.

---

## 9. Tests

**Unit specs (27, `find src -name "*.spec.ts"`):** `app.controller.spec.ts`, `case-triage/case-triage.service.spec.ts`, `child-claims/invite-code.spec.ts`, `clinic-patients/clinic-patients.service.spec.ts`, `clinic-portal/clinic-portal.spec.ts`, `common/credentials.spec.ts`, `common/redis/redis.spec.ts`, `common/storage/file-type.spec.ts`, `email/email-budget.spec.ts`, `email/providers/address.spec.ts`, `email/providers/brevo.provider.spec.ts`, `faq/faq.service.spec.ts`, `feeds/feed-algorithm.service.spec.ts` (pins ≤9 Prisma calls per `CLAUDE.md`), `legal/legal-acceptance.service.spec.ts`, `legal/legal-documents.service.spec.ts`, `marketplace/matching/matching.util.spec.ts`, `marketplace/therapist/therapist-search.service.spec.ts`, `mira/mira-journey.spec.ts`, `my-library/my-library.service.spec.ts`, `notification/action-url.spec.ts`, `notification/email-rules.spec.ts`, `organizations/org-lifecycle.service.spec.ts`, `people-onboarding/import-rows.spec.ts`, `resource-journey/journey.logic.spec.ts`, `resource-journey/resource-journey.service.spec.ts`, `users/account-deletion.service.spec.ts`, `worksheets/worksheet-files.spec.ts`.

**E2E specs (24, `test/*.e2e-spec.ts`):** `backlog-decisions`, `child-scope`, `clinic-portal`, `concern-coaching`, `concerns`, `concordance`, `developmental-reviews`, `educator-screening`, `email-lookup`, `email-outbox`, `handover`, `insights`, `library-resources`, `mira-child-access`, `nursery-claim`, `observations`, `onboard-nursery`, `people-onboarding`, `practice-setup`, `resource-journey`, `scoring`, `support-plans`, `walkin`.

**Fixture conventions (`test/helpers/fixtures.ts`, 179 lines):** module-level `export const prisma = new PrismaClient()` hitting the real `DATABASE_URL`; `scope(prefix)` → `{ tag, email: name => \`${tag}.${name}@ancc.internal\` }`; builders `mkUser(s, name, role='USER')`, `mkParentWithChild(s, childName, dob, {gender})` (User + UserProfile + Child + Guardian LEGAL_GUARDIAN with consent authority), `mkFacility(s, name, type, { withLegacyClinic })` (Organization with `kind` by type + Facility), `mkStaff(s, facilityId, name, role)`; `cleanup(s)` deletes only the namespace; `orphanShadowCount()` sanity check. Header: "this database holds real children entered by real families. A test that leaves rows behind, or worse mutates an existing child, is not a flaky test — it is a data incident." E2E runs serially (`maxWorkers: 1`, 120 s timeout). The e2e specs exercise services/Prisma directly rather than booting the full Nest app over HTTP **(inferred from fixture style; not every spec was read)**.

---

## 10. Deployment

- **`apps/api/Dockerfile.txt`** (note the extension; both guides reference `apps/api/Dockerfile`, and no `Dockerfile`, `railway.toml`, or `nixpacks.toml` exists — `ls` at root and `apps/api`): single stage `FROM node:20-slim`; apt installs build deps for `canvas` / `bcrypt` plus `chromium` (`PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium`); `ENV NODE_ENV=production`; copies root `package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json` and the `apps/api` + `packages/{types,config,ui,api-client}` manifests; `corepack prepare pnpm@10.23.0 --activate`; `pnpm install --no-frozen-lockfile` (frozen variant commented out); copies `apps/api` and `packages`; `npx prisma generate`; `pnpm --filter @upllyft/api build`; `EXPOSE ${PORT:-3001}`; `CMD ["apps/api/entrypoint.sh"]`.
- **`apps/api/entrypoint.sh`:** schema-drift guard compares the 20-char Supabase project ref in `DATABASE_URL` vs `DIRECT_URL` and exits 1 on mismatch, then `npx prisma db push --skip-generate` and `node dist/main.js`. The container path therefore uses **`db push`**, while `start:prod` uses **`migrate deploy`** (`package.json`).
- **Root `.dockerignore`:** excludes `node_modules`, `.pnpm-store`, `dist`, `.next`, `.turbo`, `out`, `.git`, `.env*` (keeps `.env.example`), IDE files, `coverage`, `apps/web-main`, `apps/landing`, `apps/mobile`, `*.md` (except `apps/api/src/**/*.md`), `docs`, `public`, `*.sql`, backup schema files; explicitly keeps `packages/**`.
- **Root `package.json`:** `packageManager: pnpm@10.23.0`, `turbo ^2.8.3`, `pnpm.onlyBuiltDependencies` lists `@prisma/client`, `@prisma/engines`, `prisma`, `bcrypt`, `canvas`, `puppeteer`, `esbuild`, `@nestjs/core`, `protobufjs`, `@firebase/util`, `@scarf/scarf`.
- **`docs/railway-deployment-guide.md`** (229 lines): one Railway service built from the repo root (Root Directory left empty, "needed for monorepo"), Docker build context = repo root so workspace files resolve; env set in the Railway dashboard in groups (core, DB, auth, email, payments, Supabase, Firebase, AI, Google OAuth); Railway's built-in CI/CD replaces GitHub Actions — push to `main` → Docker build → `/health` passes (90 s timeout) → zero-downtime traffic switch → instant rollback from any prior deployment; verify via `/health`, `/api/docs`, and a WebSocket test; optional custom domain and Railway Postgres; scaling is vertical (memory/CPU limits), no horizontal replica guidance (consistent with Redis being optional). It lists `apps/api/Dockerfile`, root `.dockerignore`, root `railway.toml` as created — only `.dockerignore` and `Dockerfile.txt` actually exist.
- **`docs/aws-fargate-deployment-guide.md`** (775 lines): alternative topology — clients → optional CloudFront → ALB (443/80, HTTP + WebSocket) → N Fargate tasks running the NestJS API (auto-scale 1→N, start at 0.5 vCPU / 1 GB) → RDS PostgreSQL; S3 for files; ECR images pushed by GitHub Actions; CloudWatch for logs/metrics/alarms; security groups restrict task port 3001 to the ALB; container health check `wget --spider http://localhost:3001/health`; a proposed **multi-stage** Dockerfile (build stage + slim runtime with Chromium). This is a plan, not the live deployment (`CLAUDE.md`: API on Railway, DB and storage on Supabase `eu-north-1`).
- **Production assumptions baked into code:** `BACKEND_URL` fallback `https://upllyftapi-production.up.railway.app` (`main.ts:206`); CORS regexes for `*.upllyft.com` / `*.safehaven-upllyft.com` (`main.ts:148-149`); Railway blocks SMTP so prod email is `EMAIL_PROVIDER=brevo` (`CLAUDE.md`).

---

## Inputs for the B2B sibling's "shared vs separate API" decision (synthesis)

| Factor | Evidence | Implication |
|---|---|---|
| Single DB, single schema, one child record | `docs/tenancy-and-multi-setting-model.md` §0; `ChildAffiliation` | A sibling that must see the same children **must share the database**; a separate Nest process can still share the Prisma schema **(inferred)** |
| Tenant claim on the JWT is one `clinicId` (= facilityId) + `organizationId`, chosen as the oldest ACTIVE `FacilityMember` | `auth.service.ts:314-352`, `jwt.strategy.ts:32-40` | Multi-site org admins are not representable on today's token; B2B needs a facility-switcher claim or per-request DB membership resolution (which `facility-scope.ts` already does) |
| Two membership systems with different role enums, plus legacy `Clinic.adminId` | `OrganizationMember(OrganizationRole)`, `FacilityMember(FacilityRole)`, `Clinic.adminId @unique` | Standardise B2B on `Organization` + `Facility` + `FacilityMember`; `OrganizationMember` is community/marketplace-flavoured |
| Lifecycle exists at org level; facility has `complianceStatus` | `OrgLifecycleStatus`, `FacilityComplianceStatus` | Reusable for B2B onboarding and review |
| Capability map is config; regulatory enums are UAE-only | `facility-capabilities.ts`, `LicenseAuthority`, `Emirate` | Employers / other geographies need new `FacilityType`s and authorities; adding one touches the mirror in `packages/types` and the parity script |
| No org subscription / seat billing model | §6 "Subscription / billing" | New tables needed for B2B plans; Stripe customer today is per `User` |
| Auth is opt-in per controller, no `@Public`, `RolesGuard` SUPERADMIN bypass | `CLAUDE.md`, `roles.guard.ts` | Any new controller is public by default — a sibling should add a global guard + `@Public()` |
| Boot is heavy (85 modules, eager SDK imports, requires Stripe/Google keys) | `CLAUDE.md`; `app.module.ts` | Favours a **separate, thin Nest app** reusing the Prisma schema and `src/common` helpers over adding modules to this process |
| Multi-replica needs Redis; crons are mostly unguarded | `redis.config.ts`, `@Cron` grep | A separate process avoids duplicate cron execution; keep crons in one app |
| Deployment drift (`Dockerfile.txt`, `db push` vs `migrate deploy`, missing `railway.toml`) | §10 | Start the sibling from a clean multi-stage Dockerfile and a single migration path |
| Error envelope and validation conventions are simple and stable | `all-exceptions.filter.ts`, `main.ts:162-170` | Easy to replicate for client parity |
