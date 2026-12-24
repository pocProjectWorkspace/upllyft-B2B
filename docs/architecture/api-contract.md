# API contract consumed by `upllyft-B2B`

Every endpoint this app calls on the Upllyft platform API (`apps/api` in `pocProjectWorkspace/upllyft`, mapped at `9eda9ea`). Paths are relative to the API's global prefix `/api`, reached from the browser through the Next.js rewrite. Types for every payload are in `packages/types/src/{organization,facility,user}.ts`; call sites are in `apps/web/src/lib/api/*.ts` and `packages/api-client/src/auth.ts`.

Auth column: **Jwt** = bearer token required; **public** = none; **ADMIN** = `@Roles(ADMIN)` (SUPERADMIN passes).

## Auth (`packages/api-client/src/auth.ts`, `apps/web/src/lib/api/auth.ts`)

| Method | Path | Auth | Used by |
|---|---|---|---|
| POST | `/auth/login` | public | `/login` |
| POST | `/auth/logout` | Jwt | sign-out |
| POST | `/auth/refresh` | public | axios 401 interceptor, `AuthProvider` |
| GET | `/auth/me` | Jwt | `AuthProvider`, server-side `fetchServerUser` |
| GET | `/auth/captcha/generate` | public | `/forgot-password` |
| POST | `/auth/forgot-password` | public | `/forgot-password` |
| POST | `/auth/reset-password` | public | `/reset-password` |
| GET | `/auth/google` | public (redirect, not rewrite) | "Continue with Google" → `/callback?accessToken&refreshToken` |

## Organisations (`apps/web/src/lib/api/organizations.ts`)

| Method | Path | Auth | Used by |
|---|---|---|---|
| GET | `/organizations/my` | Jwt | `/` resolver, `OrgProtect`, `useOrgAccess` |
| GET | `/organizations/:slug` | public | org layout, overview, settings |
| GET | `/organizations/:slug/stats` | Jwt (member) | overview |
| PATCH | `/organizations/:slug/settings` | Jwt (org ADMIN) | settings, logo upload |
| POST | `/organizations/:slug/asset` (multipart `file`, `type=logo\|banner`) | Jwt (org ADMIN) | logo upload |
| GET | `/organizations/:slug/setup` | Jwt (org ADMIN or platform ADMIN) | setup wizard |
| PATCH | `/organizations/:slug/setup` | Jwt (org ADMIN), only while `SETTING_UP` | setup wizard |
| POST | `/organizations/:slug/setup/submit` | Jwt (org ADMIN) | setup wizard → `IN_REVIEW` |
| GET | `/organizations/:slug/members` | Jwt (member) | staff page |
| POST | `/organizations/:slug/members` (`{ email, role, name? }`) | Jwt (org ADMIN) | invite form |
| GET | `/organizations/:slug/invitations` | Jwt (org ADMIN) | staff → invitations tab |
| DELETE | `/organizations/invitations/:id` | Jwt (org ADMIN) | revoke invitation |
| POST | `/organizations/:slug/members/:memberId/approve` (`{ approve }`) | Jwt (org ADMIN) | staff actions |
| POST | `/organizations/:slug/members/:memberId/suspend` (`{ reason? }`) | Jwt (org ADMIN) | staff actions |
| POST | `/organizations/:slug/members/:memberId/deactivate` (`{ reason? }`) | Jwt (org ADMIN) | staff actions |
| POST | `/organizations/:slug/members/:memberId/reactivate` | Jwt (org ADMIN) | staff actions |

## Invitations to the signed-in user

| Method | Path | Auth | Used by |
|---|---|---|---|
| GET | `/organizations/invitations/verify/:token` | public | `/accept-invitation` |
| GET | `/organizations/invitations/my` | Jwt | `/invitations` |
| POST | `/organizations/invitations/accept` (`{ token }`) → `{ nextPath }` | Jwt | `/invitations` |
| POST | `/organizations/invitations/decline` (`{ token }`) | Jwt | `/invitations` |

## Facilities, rooms, staff, roster (`apps/web/src/lib/api/facilities.ts`)

| Method | Path | Auth | Used by |
|---|---|---|---|
| GET | `/facilities` | Jwt | every site the caller staffs (all for platform admins); filtered by `organizationId` client-side |
| POST | `/facilities` | Jwt + Roles(EDUCATOR, ORGANIZATION, THERAPIST, ADMIN, SUPERADMIN); service allows NURSERY \| SCHOOL | add site |
| GET | `/facilities/:facilityId` | Jwt (facility member) | facility detail (ships `capabilities`) |
| PATCH | `/facilities/:facilityId` | Jwt (facility admin) | edit site |
| GET | `/facilities/:facilityId/rooms` | Jwt (facility member) | rooms tab, add-child dialog |
| POST | `/facilities/:facilityId/rooms` | Jwt (facility admin) | add room |
| PATCH | `/facilities/:facilityId/rooms/:roomId` | Jwt (facility admin) | edit room |
| DELETE | `/facilities/:facilityId/rooms/:roomId` | Jwt (facility admin) | delete room |
| GET | `/facilities/:facilityId/members` | Jwt (facility member) | staff tab, site staff view |
| POST | `/facilities/:facilityId/members` (`{ email, role }`, existing user) | Jwt (facility admin) | add staff |
| PATCH | `/facilities/:facilityId/members/:memberId` (`{ role }`) | Jwt (facility admin) | change role |
| DELETE | `/facilities/:facilityId/members/:memberId` | Jwt (facility admin) | remove staff |
| GET | `/facilities/:facilityId/roster` | Jwt (facility member) | children tab, children page, overview counts |
| POST | `/facilities/:facilityId/roster` | Jwt (facility admin) | add child (guardian claim email) |
| PATCH | `/facilities/:facilityId/roster/:affiliationId` (`{ roomId?, keyworkerId? }`) | Jwt (facility admin) | placement (hook wired, no UI yet) |
| POST | `/facilities/:facilityId/roster/:affiliationId/request-screening-consent` | Jwt (facility admin) | roster actions |
| POST | `/facilities/:facilityId/roster/:affiliationId/resend-claim` | Jwt (facility admin) | roster actions |
| DELETE | `/facilities/:facilityId/roster/:affiliationId` | Jwt (facility admin) | end enrolment |

## Platform admin (`apps/web/src/lib/api/admin.ts`)

| Method | Path | Auth | Used by |
|---|---|---|---|
| GET | `/organizations` | ADMIN | admin dashboard, organisations list |
| POST | `/organizations` (`{ name, kind?, adminEmail, adminName?, description? }`) → org at `INVITED` + email | ADMIN | create organisation |
| POST | `/organizations/admin/:id/review` (`{ action, note? }`) | ADMIN | review dialog |
| POST | `/organizations/admin/:id/resend-invite` | ADMIN | re-send admin invite |
| POST | `/facilities/onboard` (`{ name, type: NURSERY\|SCHOOL, adminEmail, licenseAuthority?, emirate?, licenseNo? }`) | ADMIN, SUPERADMIN | onboard nursery |

## Shapes worth knowing

- Lifecycle: `INVITED → SETTING_UP → IN_REVIEW → ACTIVE` with `SUSPENDED` from `ACTIVE`; `SEND_BACK` returns `IN_REVIEW → SETTING_UP` and sets `reviewNote`.
- `GET /organizations/:slug/setup` returns `missing: string[]`, the human-readable fields still required before `submit` succeeds (`description`, country, city, email or phone).
- `GET /facilities/:id` returns `capabilities` (the `FACILITY_CAPABILITIES[type]` map) so the UI never infers what a site may do from its type.
- Roster rows carry two separate booleans: `consentGranted` (may observe; `false` = record locked) and `screeningConsentGranted`.
- The API error envelope is `{ statusCode, timestamp, path, method, message }`; `message` is a string or an array of strings.

## Gaps this app would benefit from (platform backlog)

- An org-wide roster endpoint (`GET /organizations/:slug/children`) to replace the per-facility fan-out.
- `GET /organizations/:slug/members/:id` (the parent resolves one member from the whole list).
- A facility-aware token or switcher: the JWT carries a single `clinicId`, so multi-site admins rely on DB-resolved membership (`assertFacilityMember`), which this app already assumes.
- Clinic creation through `POST /facilities` (today only NURSERY | SCHOOL).
