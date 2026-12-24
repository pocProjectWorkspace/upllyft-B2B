'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { StaffImport } from '@/components/org/staff-import';
import { PageHeader } from '@/components/page-header';
import { FormSkeleton } from '@/components/skeletons';
import { useOrgAccess, useOrganization } from '@/hooks/use-organizations';

export default function StaffImportPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { canManage, isResolved } = useOrgAccess(slug);
  const org = useOrganization(slug);

  // Importing people is an admin action; members go back to the staff list.
  useEffect(() => {
    if (isResolved && !canManage) router.replace(`/org/${slug}/staff`);
  }, [isResolved, canManage, router, slug]);

  if (!isResolved || !canManage) return <FormSkeleton bare />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link
            href={`/org/${slug}/staff`}
            className="inline-flex items-center gap-1 hover:text-teal-700"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Staff
          </Link>
        }
        title="Import staff from a spreadsheet"
        description="Bring in many therapists at once. New people get an account and a set-password email; people already on Upllyft are added to the organisation."
      />
      <StaffImport slug={slug} organizationName={org.data?.name} />
    </div>
  );
}
