import { apiClient } from '@upllyft-b2b/api-client';
import type {
  StaffImportResult,
  StaffImportTemplateFormat,
} from '@upllyft-b2b/types';

/** Organisation-scoped base for the platform's bulk therapist onboarding. */
export function staffImportBase(slug: string): string {
  return `/organizations/${encodeURIComponent(slug)}/onboarding`;
}

export async function downloadStaffTemplate(
  slug: string,
  format: StaffImportTemplateFormat,
): Promise<void> {
  const { data } = await apiClient.get(
    `${staffImportBase(slug)}/therapists/template`,
    {
      params: { format },
      responseType: 'blob',
    },
  );
  const url = URL.createObjectURL(data as Blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `upllyft-staff-template.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** `dryRun: true` validates every row and reports what would happen; nothing is created. */
export async function importStaff(
  slug: string,
  file: File,
  dryRun: boolean,
): Promise<StaffImportResult> {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('dryRun', String(dryRun));
  const { data } = await apiClient.post<StaffImportResult>(
    `${staffImportBase(slug)}/therapists/import`,
    fd,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}
