'use client';

import { Skeleton } from '@upllyft-b2b/ui';
import { Activity, UserPlus, Users } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useClinicAccess } from '@/hooks/use-clinic-access';
import { usePatients } from '@/hooks/use-clinic-patients';

/**
 * Clinic dashboard, ported from the platform's `/clinic`. The platform has no
 * dedicated endpoint; it derives the tiles from the patients list totals
 * (limit=1 queries), which is kept here.
 */
export default function ClinicDashboardPage() {
  const { slug, facilityId } = useParams<{
    slug: string;
    facilityId: string;
  }>();
  const { facility, canManageClinic } = useClinicAccess(slug, facilityId);
  const base = `/org/${slug}/clinic/${facilityId}`;

  const all = usePatients(facilityId, { limit: 1 });
  const intake = usePatients(facilityId, { limit: 1, status: ['INTAKE'] });
  const active = usePatients(facilityId, { limit: 1, status: ['ACTIVE'] });

  const tiles = [
    {
      label: 'Total patients',
      query: all,
      href: `${base}/patients`,
      icon: Users,
    },
    {
      label: 'In intake',
      query: intake,
      href: `${base}/patients?status=INTAKE`,
      icon: UserPlus,
    },
    {
      label: 'Active',
      query: active,
      href: `${base}/patients?status=ACTIVE`,
      icon: Activity,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {facility.data?.name ?? 'Clinic'} Dashboard
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Patients, intake and activity at this clinic.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {tiles.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow"
          >
            <div className="p-2 bg-teal-50 rounded-xl text-teal-600 w-fit">
              <t.icon className="w-5 h-5" aria-hidden="true" />
            </div>
            {t.query.isPending ? (
              <Skeleton className="mt-3 h-8 w-12 rounded-lg" />
            ) : t.query.isError ? (
              <p className="mt-3 text-sm text-red-600">Couldn’t load</p>
            ) : (
              <p className="mt-3 text-2xl font-bold text-gray-900">
                {t.query.data.meta.total}
              </p>
            )}
            <p className="text-sm text-gray-500">{t.label}</p>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h2 className="font-semibold text-gray-900">Quick actions</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`${base}/patients?status=INTAKE`}
            className="px-4 py-2.5 text-sm font-medium rounded-xl bg-amber-100 text-amber-800 hover:bg-amber-200"
          >
            Open intake queue
          </Link>
          {canManageClinic && (
            <Link
              href={`${base}/patients?new=1`}
              className="px-4 py-2.5 text-sm font-medium rounded-xl bg-teal-600 text-white hover:bg-teal-700"
            >
              Register walk-in patient
            </Link>
          )}
          <Link
            href={`/org/${slug}/facilities/${facilityId}?tab=staff`}
            className="px-4 py-2.5 text-sm font-medium rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            Manage staff
          </Link>
        </div>
        <p className="mt-4 text-xs text-gray-400">
          Therapists, Today’s Board, Outcomes, Revenue and Settings are being
          ported next and show as “Soon” in the sidebar.
        </p>
      </div>
    </div>
  );
}
