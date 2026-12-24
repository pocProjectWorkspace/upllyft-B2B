import type { OrgKind } from './facility';

/** The organisation's own lifecycle. Only ACTIVE orgs open the workspace. */
export type OrgStatus =
  'INVITED' | 'SETTING_UP' | 'IN_REVIEW' | 'ACTIVE' | 'SUSPENDED';

export const ORG_STATUSES: readonly OrgStatus[] = [
  'INVITED',
  'SETTING_UP',
  'IN_REVIEW',
  'ACTIVE',
  'SUSPENDED',
];

/** Platform-admin review actions on `POST /organizations/admin/:id/review`. */
export type OrgReviewAction =
  'ACTIVATE' | 'SEND_BACK' | 'SUSPEND' | 'REACTIVATE';

/** Legacy org-level membership (`OrganizationMember`). Facility staff use `FacilityRole`. */
export type OrgMemberRole = 'ADMIN' | 'MEMBER';

export type OrgMemberStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'DEACTIVATED'
  | 'REJECTED'
  | 'INVITED'
  | 'AWAITING_REVIEW';

/** `GET /organizations/:slug` */
export interface Organization {
  id: string;
  name: string;
  slug: string;
  kind?: OrgKind;
  description?: string | null;
  logo?: string | null;
  banner?: string | null;
  website?: string | null;
  region?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  accentColor?: string | null;
  status?: OrgStatus;
  createdAt?: string;
  updatedAt?: string;
}

/** `GET /organizations/:slug/stats` */
export interface OrgStats {
  org: Organization;
  memberCount: number;
  communityCount: number;
  upcomingEventCount: number;
  pendingApprovals: number;
  pendingFamilies: number;
}

/** One row of `GET /organizations/my`. */
export interface MyOrgMembership {
  role: OrgMemberRole;
  status: OrgMemberStatus | string;
  joinedAt: string | null;
  organization: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
    primaryColor?: string | null;
    status?: OrgStatus;
  };
}

/** `GET /organizations/:slug/setup` */
export interface OrgSetup {
  id: string;
  name: string;
  slug: string;
  kind: OrgKind | string;
  status: OrgStatus;
  reviewNote: string | null;
  setupSubmittedAt: string | null;
  profile: {
    description: string | null;
    logo: string | null;
    website: string | null;
  };
  contact: {
    region: string | null;
    city: string | null;
    address: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    registrationNumber: string | null;
  };
  team: { memberCount: number; pendingInvites: number };
  /** Human-readable fields still needed before submitting. */
  missing: string[];
}

export type OrgSetupUpdate = Partial<OrgSetup['profile'] & OrgSetup['contact']>;

/** One row of `GET /organizations/:slug/members`. */
export interface OrgMember {
  id: string;
  userId: string;
  role: OrgMemberRole;
  status: OrgMemberStatus;
  joinedAt: string | null;
  invited?: boolean;
  user: {
    id: string;
    name: string | null;
    email: string;
    image?: string | null;
    role: string;
    verificationStatus: string;
  };
}

export type OrgInvitationStatus =
  'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED' | 'EXPIRED';

/** `GET /organizations/invitations/my` and `GET /organizations/:slug/invitations`. */
export interface OrgInvitation {
  id: string;
  email: string;
  organizationId: string;
  role: string;
  token: string;
  status: OrgInvitationStatus;
  invitedById: string;
  expiresAt: string;
  createdAt: string;
  name?: string | null;
  organization?: { name: string; logo?: string | null };
  invitedBy?: { name: string | null; email: string };
}

/** `GET /organizations/invitations/verify/:token` (public). */
export interface VerifiedInvitation {
  invitation: {
    email: string;
    organization: { name: string } | null;
    invitedBy: { name: string | null } | null;
  };
  userExists: boolean;
}

/** One row of the platform-admin `GET /organizations` list. */
export interface AdminOrganization {
  id: string;
  name: string;
  slug: string;
  kind?: OrgKind;
  description?: string | null;
  logo?: string | null;
  status?: OrgStatus;
  reviewNote?: string | null;
  setupSubmittedAt?: string | null;
  createdAt?: string;
  admin?: { id: string; name: string | null; email: string } | null;
  pendingAdminInvite?: { email: string; expiresAt: string } | null;
  _count?: { members?: number; facilities?: number };
}

export interface CreateOrganizationPayload {
  name: string;
  description?: string;
  kind?: OrgKind;
  adminEmail: string;
  adminName?: string;
}

export interface ReviewOrganizationPayload {
  action: OrgReviewAction;
  note?: string;
}

export interface UpdateOrgSettingsPayload {
  name?: string;
  description?: string;
  website?: string;
  logo?: string;
  banner?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
}

export interface InviteOrgMemberPayload {
  email: string;
  role: OrgMemberRole | string;
  name?: string;
  branch?: string;
  note?: string;
  memberType?: string;
}
