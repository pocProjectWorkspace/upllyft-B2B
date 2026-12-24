/** Spreadsheet staff import (`/organizations/:slug/onboarding/therapists/*`). */

export type StaffImportOutcome =
  'created' | 'linked' | 'exists' | 'would-create' | 'would-link' | 'error';

export interface StaffImportRow {
  row: number;
  email: string | null;
  name: string | null;
  outcome: StaffImportOutcome;
  message: string;
}

export interface StaffImportResult {
  dryRun: boolean;
  total: number;
  created: number;
  linked: number;
  skipped: number;
  errors: number;
  /** Set-password emails this import sends, and over how many days (daily email cap). */
  emails: {
    emails: number;
    dailyLimit: number | null;
    alreadyQueued: number;
    days: number;
  };
  rows: StaffImportRow[];
}

export type StaffImportTemplateFormat = 'xlsx' | 'csv';
