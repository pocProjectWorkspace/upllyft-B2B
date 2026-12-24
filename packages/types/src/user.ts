export enum UserRole {
  USER = 'USER',
  THERAPIST = 'THERAPIST',
  EDUCATOR = 'EDUCATOR',
  ORGANIZATION = 'ORGANIZATION',
  ADMIN = 'ADMIN',
  SUPERADMIN = 'SUPERADMIN',
  MODERATOR = 'MODERATOR',
  BILLING = 'BILLING',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/** Shape of `GET /auth/me` on the Upllyft API. */
export interface User {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  phone?: string;
  location?: string;
  city?: string | null;
  state?: string | null;
  country?: string;
  preferredRegion?: string;
  /** Origin of the account, e.g. an SSO partner id, when provisioned externally. */
  ssoSource?: string | null;
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
  clinic?: {
    id: string;
    name: string;
    logoUrl?: string | null;
    bannerUrl?: string | null;
    primaryColor?: string | null;
    secondaryColor?: string | null;
    accentColor?: string | null;
  } | null;
}

/** Platform staff: the API's RolesGuard lets SUPERADMIN through every ADMIN check. */
export const PLATFORM_ADMIN_ROLES: readonly UserRole[] = [
  UserRole.ADMIN,
  UserRole.SUPERADMIN,
];

export function isPlatformAdmin(
  role: UserRole | string | null | undefined,
): boolean {
  return role === UserRole.ADMIN || role === UserRole.SUPERADMIN;
}
