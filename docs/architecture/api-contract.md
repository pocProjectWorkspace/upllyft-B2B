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

## Added by platform PR #93 (`pocProjectWorkspace/upllyft#93`, open, not yet merged)

| Method | Path | Auth | Used by |
|---|---|---|---|
| GET | `/organizations/:slug/children` (`?facilityId=`) → facility roster rows + `facilityId`, `facilityName` | Jwt (org member, site staff or platform admin; 404 otherwise) | overview counts, children page (`useOrgChildren`; falls back to per-site fan-out when the API answers 404) |
| POST | `/facilities` with `type: CLINIC` | platform ADMIN/SUPERADMIN or ACTIVE ADMIN `OrganizationMember` of `organizationId` | add-site dialog (`allowClinic` for org admins) |
| GET | `/auth/me` → adds `facilityMemberships[]` (`facilityId, facilityName, facilityType, organizationId, organizationSlug, role, status`) and flattened `organizationMemberships[]` (`organizationId, slug, name, role, status`) | Jwt | resolver (site-only staff reach their org), `OrgProtect` (`hasAccess`), future site switcher |
| — | `ORG_APP_URL` env on the API: organisation-admin invitation links point at this app | — | invitation emails land on `/accept-invitation` here |

The app runs against an API with or without this PR: the roster hook detects the 404 and fans out, `facilityMemberships` is optional on `User`, and clinic creation simply surfaces the API's rejection message on older deployments.

## Clinic workspace (`apps/web/src/lib/api/clinic-patients.ts`)

Ported from the platform's `/clinic` section. Every call passes `?facilityId=` (the clinic in the URL, `/org/[slug]/clinic/[facilityId]`); list status filters are sent as `status[]`.

| Method | Path | Auth (platform PR #94) | Used by |
|---|---|---|---|
| GET | `/admin/patients` (`search, status[], therapistId, page, limit`) → `{ data: PatientListItem[], meta }` | platform admin, ACTIVE facility member, or ACTIVE org ADMIN; 404 otherwise | patients list, dashboard tiles (`limit=1`) |
| GET | `/admin/patients/therapists` → `TherapistOption[]` (`assignable`, `unassignableReason`) | same | assign dialog, therapist filter |
| GET | `/admin/patients/:childId` → `PatientDetail` (demographics, health, parent, cases with sessions and optional `ieps`, assessments) | same; **403** until the guardian grants ASSESSMENT consent (walk-ins) | patient detail |
| PATCH | `/admin/patients/:childId` `{ status }` | write seat (platform admin, org ADMIN, facility OWNER/ADMIN/CLINICAL_LEAD/THERAPIST) | status dropdown |
| POST | `/admin/patients/:childId/assign` `{ therapistId }` → `{ caseId, caseNumber?, action: case_created \| therapist_added, warning? }` | write seat | assign dialog (creates the case `CM-YYYYMMDD-XXXX`, child → ACTIVE) |
| POST | `/admin/patients` (walk-in) → `WalkinPatientResult` (`claimSent`) | write seat | New Patient dialog |
| GET | `/admin/outcomes/patient/:childId` → `PatientOutcomeDetail` | as list | Outcomes tab |
| GET | `/consent/patient/:parentUserId` → `ConsentForm[]`; POST `/consent/send` | platform `ADMIN`/`THERAPIST` roles only, unscoped (DocuSign) | consent panel on the detail page (send button hidden for other roles; 403 shown as a note) |

Without PR #94 the API ignores `facilityId` and scopes to the caller's JWT clinic, and only platform `ADMIN`/`THERAPIST` pass; org admins without a clinic token get 403, which the screens show as an error state.

## Clinic therapists (`apps/web/src/lib/api/clinic-therapists.ts`)

Ported from the platform's `/clinic/therapists`. Two id spaces, as on the platform: directory, detail, schedule and licence routes take the **TherapistProfile id**; the `/admin/clinic/therapists/:id/*` management routes take the **User id** (`TherapistDetail.userId`). Every call passes `?facilityId=` (platform PR #95, stacked on #94).

| Method | Path | Auth (platform PR #95) | Used by |
|---|---|---|---|
| GET | `/admin/therapists` (`search, specialty, availability, credentialStatus`) -> `TherapistListItem[]` | platform admin, ACTIVE facility member, or ACTIVE org ADMIN; 404 otherwise | directory cards, specialty options |
| GET | `/admin/therapists/schedule` (`date` or `startDate,endDate`) -> `ConsolidatedSchedule` | same | consolidated schedule (Day / Week / List) |
| GET | `/admin/therapists/:id` -> `TherapistDetail` (availability, caseload, performance) | same; 404 outside the facility | therapist detail |
| GET | `/admin/therapists/:id/schedule` (`startDate,endDate`) -> `ScheduleAppointment[]` | same | Schedule tab (week) |
| PATCH | `/admin/therapists/:id/credentials` `{ licenceNumber?, licenceExpiry?, credentialStatus? }` | write seat | Verify Licence form (Credentials tab) |
| POST | `/admin/clinic/therapists` `{ name, email, title?, phone?, specializations? }` -> `CreateTherapistResult` (`invited`) | write seat; the clinic is the facility (`Clinic.id === Facility.id`) | Add Therapist dialog |
| PATCH | `/admin/clinic/therapists/:userId/schedule` `{ availability[] }` | write seat | Edit Schedule dialog (replaces the whole set) |
| GET/POST/PATCH/DELETE | `/admin/clinic/therapists/:userId/session-types[/:id]`, POST `.../pricing` | write seat (GET: any member) | Session Types tab and dialog (saved as a diff) |
| GET/POST/DELETE | `/admin/therapists/:id/credentials[/:credId]`, GET `.../download` | platform `ADMIN` (`MODERATOR` may read), **unscoped** | Documents section, shown read-only to everyone else |

Booking rows link to the hub (`APP_URLS.main` + `/booking/bookings/:id`); this app has no booking screens.

## Gaps this app would benefit from (platform backlog)

- ~~An org-wide roster endpoint~~ — PR #93.
- `GET /organizations/:slug/members/:id` (the parent resolves one member from the whole list).
- ~~A facility-aware token or switcher~~ — PR #93 exposes memberships on `/auth/me`; the token itself is unchanged by design.
- ~~Clinic creation through `POST /facilities`~~ — PR #93 (org admins and platform staff).
- ~~Facility-scoped clinic patients/outcomes~~ — PR #94 (`?facilityId=` on `/admin/patients*` and `/admin/outcomes*`).
- ~~Facility-scoped clinic therapists~~ — PR #95 (`?facilityId=` on `/admin/therapists*` and `/admin/clinic/therapists*`; also fixes the consolidated schedule listing every therapist on the platform).
- Facility-scoped credential documents (`/admin/therapists/:id/credentials`, today platform ADMIN only and unscoped).
- Facility-scoped `/consent/*` (today role-gated to platform ADMIN/THERAPIST and unscoped) and `/admin/tracking*`, `/admin/reports*`, `/admin/outcomes` summaries for the remaining clinic sections.
