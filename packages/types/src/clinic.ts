/**
 * Clinic workspace (ported from the platform's `/clinic` section).
 * Shapes mirror `apps/web-main/src/clinic/lib/admin-api.ts` and the
 * `clinic-patients` / `clinic-outcomes` services on the API.
 */

export type ClinicStatus = 'INTAKE' | 'ACTIVE' | 'ON_HOLD' | 'DISCHARGED';

export const CLINIC_STATUSES: readonly ClinicStatus[] = [
  'INTAKE',
  'ACTIVE',
  'ON_HOLD',
  'DISCHARGED',
];

export interface PaginatedList<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

/** One row of `GET /admin/patients`. */
export interface PatientListItem {
  id: string;
  firstName: string;
  lastName?: string | null;
  nickname: string | null;
  dateOfBirth: string;
  gender: string;
  clinicStatus: ClinicStatus;
  createdAt: string;
  conditions: { type: string; severity: string | null }[];
  parent: {
    id: string | null;
    name: string;
    email: string | null;
    phone: string | null;
    avatar: string | null;
    /** False until the guardian has claimed the child; they can see nothing until then. */
    onPlatform?: boolean;
  } | null;
  assignedTherapist: { id: string; name: string; avatar: string | null } | null;
  activeCaseCount: number;
  lastActivity: string | null;
  /** False = the record is locked until the guardian grants ASSESSMENT consent. */
  consentGranted?: boolean;
  latestScreening: {
    status: string;
    completedAt: string | null;
    overallScore: number | null;
  } | null;
}

export interface ListPatientsParams {
  search?: string;
  status?: ClinicStatus[];
  therapistId?: string;
  ageMin?: number;
  ageMax?: number;
  page?: number;
  limit?: number;
  sortBy?: 'firstName' | 'dateOfBirth' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

/** One row of `GET /admin/patients/therapists`. */
export interface TherapistOption {
  id: string;
  profileId: string;
  name: string;
  email: string;
  avatar: string | null;
  specializations: string[];
  userSpecialization?: string | null;
  /** False while the licence is unverified or expired; the API refuses them. */
  assignable: boolean;
  unassignableReason: string | null;
}

/** What `POST /admin/patients/:childId/assign` reports back. */
export interface AssignTherapistResult {
  caseId: string;
  caseNumber?: string;
  action: 'case_created' | 'therapist_added';
  warning?: 'added_to_existing_case' | 'therapist_already_assigned';
}

export interface CreateWalkinPatientPayload {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail?: string;
  guardianRelationship?: string;
  primaryConcern?: string;
  referralSource?: string;
}

export interface WalkinPatientResult {
  id: string;
  firstName: string;
  lastName?: string | null;
  dateOfBirth: string;
  gender: string;
  clinicStatus: ClinicStatus;
  createdAt: string;
  parent: {
    id: null;
    name: string;
    email: string | null;
    phone: string | null;
    onPlatform: false;
  };
  claimSent: boolean;
}

/** `GET /admin/patients/:childId`. */
export interface PatientDetail {
  id: string;
  firstName: string;
  lastName?: string | null;
  nickname: string | null;
  dateOfBirth: string;
  gender: string;
  clinicStatus: ClinicStatus;
  createdAt: string;
  demographics: {
    address: string | null;
    city: string | null;
    state: string | null;
    nationality: string | null;
    primaryLanguage: string | null;
    schoolType: string | null;
    grade: string | null;
    currentSchool: string | null;
  };
  health: {
    hasCondition: boolean;
    diagnosisStatus: string | null;
    conditions: { conditionType: string; severity: string | null }[];
    takingMedications: boolean | null;
    medicationDetails: string | null;
    developmentalConcerns: string | null;
    delayedMilestones: boolean | null;
    delayedMilestonesDetails: string | null;
  };
  parent: {
    id: string | null;
    name: string;
    email: string | null;
    phone: string | null;
    avatar: string | null;
    onPlatform?: boolean;
  } | null;
  parentProfile: {
    fullName: string | null;
    phoneNumber: string | null;
    alternatePhone: string | null;
    email: string | null;
    relationshipToChild: string | null;
  } | null;
  cases: PatientCase[];
  assessments: PatientAssessment[];
  latestMiraConversation: {
    id: string;
    title: string | null;
    updatedAt: string;
  } | null;
}

export interface PatientCase {
  id: string;
  caseNumber: string;
  status: string;
  diagnosis: string | null;
  openedAt: string;
  primaryTherapist: {
    id: string;
    name: string;
    avatar: string | null;
    specialization: string[];
  } | null;
  therapists: { id: string; name: string; role: string }[];
  goalCount: number;
  sessions: {
    id: string;
    scheduledAt: string;
    attendanceStatus: string;
    sessionType: string | null;
    noteFormat: string | null;
    therapist: { id: string; name: string } | null;
  }[];
  ieps?: {
    id: string;
    status: string;
    reviewDate: string | null;
    goals: {
      id: string;
      domain: string;
      goalText: string;
      status: string;
      currentProgress: number | null;
      targetDate: string | null;
    }[];
  }[];
}

export interface PatientAssessment {
  id: string;
  status: string;
  overallScore: number | null;
  domainScores: Record<string, number> | null;
  flaggedDomains: string[];
  completedAt: string | null;
  createdAt: string;
  hasReport: boolean;
}

export interface GoalTimelineEntry {
  goalId: string;
  goalTitle: string;
  domain: string;
  status: string;
  currentProgress: number;
  ratings: {
    sessionId: string;
    sessionDate: string;
    rating: string;
    value: number | null;
  }[];
}

/** `GET /admin/outcomes/patient/:childId`. */
export interface PatientOutcomeDetail {
  child: { id: string; name: string; age: number };
  therapist: { id: string; name: string } | null;
  sessionCount: number;
  lastSessionDate: string | null;
  lastTherapistName: string | null;
  lastSessionNoteExcerpt: string | null;
  goalBreakdown: {
    progressing: number;
    maintaining: number;
    regression: number;
    achieved: number;
  };
  goalTimeline: GoalTimelineEntry[];
  sessionDates: { id: string; date: string }[];
  screeningScores: {
    date: string;
    overallScore: number | null;
    domains: Record<string, number> | null;
  }[];
  screeningDelta: number | null;
  milestones: {
    id: string;
    domain: string;
    description: string;
    achievedAt: string | null;
  }[];
}

/** DocuSign consent form (`/consent/*`). `patientId` is the PARENT's user id. */
export interface ConsentForm {
  id: string;
  patientId: string;
  intakeId: string;
  envelopeId: string | null;
  status: 'PENDING' | 'SENT' | 'SIGNED' | 'DECLINED' | 'EXPIRED';
  sentAt: string | null;
  signedAt: string | null;
  documentUrl: string | null;
  sentBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SendConsentPayload {
  patientId: string;
  intakeId: string;
  patientName: string;
  parentName: string;
  parentEmail: string;
}
