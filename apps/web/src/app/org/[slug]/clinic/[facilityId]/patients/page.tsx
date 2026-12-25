'use client';

import type { ClinicStatus } from '@upllyft-b2b/types';
import { Avatar } from '@upllyft-b2b/ui';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { AssignTherapistModal } from '@/components/clinic/patients/assign-therapist-modal';
import { NewPatientModal } from '@/components/clinic/patients/new-patient-modal';
import { PatientStatusBadge } from '@/components/clinic/patient-status-badge';
import { ErrorState } from '@/components/error-state';
import { RowsSkeleton } from '@/components/skeletons';
import { useClinicAccess } from '@/hooks/use-clinic-access';
import { usePatients, useTherapistOptions } from '@/hooks/use-clinic-patients';
import { patientFullName } from '@/lib/api/clinic-patients';
import { calculateAge, formatDateUS, timeAgo } from '@/lib/clinic-format';

const STATUS_OPTIONS: { value: ClinicStatus; label: string }[] = [
  { value: 'INTAKE', label: 'Intake' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'DISCHARGED', label: 'Discharged' },
];
const PAGE_SIZE = 20;

/**
 * Patients list, ported from the platform's `/clinic/patients`: debounced search,
 * multi-status + therapist filters, 20 per page, and the "Intake Queue" card view
 * when INTAKE is the only status selected. Honours `?status=` from the dashboard.
 */
function PatientsPage() {
  const { slug, facilityId } = useParams<{
    slug: string;
    facilityId: string;
  }>();
  const params = useSearchParams();
  const { canManageClinic } = useClinicAccess(slug, facilityId);
  const base = `/org/${slug}/clinic/${facilityId}/patients`;

  const initialStatus = STATUS_OPTIONS.find(
    (o) => o.value === params.get('status'),
  )?.value;
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ClinicStatus[]>(
    initialStatus ? [initialStatus] : [],
  );
  const [therapistFilter, setTherapistFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [assignChild, setAssignChild] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [showNewPatient, setShowNewPatient] = useState(
    params.get('new') === '1',
  );

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      status: statusFilter.length ? statusFilter : undefined,
      therapistId: therapistFilter || undefined,
    }),
    [page, search, statusFilter, therapistFilter],
  );
  const patientsQuery = usePatients(facilityId, queryParams);
  const therapists = useTherapistOptions(facilityId);

  const isIntakeView =
    statusFilter.length === 1 && statusFilter[0] === 'INTAKE';
  const patients = patientsQuery.data?.data ?? [];
  const meta = patientsQuery.data?.meta ?? {
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 0,
  };
  const hasActiveFilters =
    statusFilter.length > 0 || !!therapistFilter || !!search;

  const toggleStatus = (status: ClinicStatus) => {
    setStatusFilter((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status],
    );
    setPage(1);
  };
  const clearFilters = () => {
    setStatusFilter([]);
    setTherapistFilter('');
    setSearchInput('');
    setSearch('');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          <p className="text-sm text-gray-500 mt-1">
            {meta.total} patient{meta.total !== 1 ? 's' : ''} registered
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusFilter(['INTAKE']);
              setPage(1);
            }}
            aria-pressed={isIntakeView}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-colors ${
              isIntakeView
                ? 'bg-amber-100 text-amber-800'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Intake Queue
          </button>
          {canManageClinic && (
            <button
              type="button"
              onClick={() => setShowNewPatient(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl bg-teal-600 hover:bg-teal-700 text-white transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              New Patient
            </button>
          )}
        </div>
      </div>

      {/* Search + Filters */}
      <div className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search patients by name, parent, or email..."
              aria-label="Search patients"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border transition-colors ${
              showFilters || hasActiveFilters
                ? 'bg-teal-50 text-teal-700 border-teal-200'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <Filter className="w-4 h-4" aria-hidden="true" />
            Filters
            {hasActiveFilters && (
              <span className="w-5 h-5 bg-teal-600 text-white text-xs rounded-full flex items-center justify-center">
                {statusFilter.length + (therapistFilter ? 1 : 0)}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Status</span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs text-teal-600 hover:text-teal-700 font-medium"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleStatus(opt.value)}
                  aria-pressed={statusFilter.includes(opt.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    statusFilter.includes(opt.value)
                      ? 'bg-teal-50 text-teal-700 border-teal-300'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {(therapists.data?.length ?? 0) > 0 && (
              <>
                <span className="text-sm font-medium text-gray-700 block">
                  Therapist
                </span>
                <select
                  value={therapistFilter}
                  onChange={(e) => {
                    setTherapistFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by therapist"
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                >
                  <option value="">All therapists</option>
                  {therapists.data!.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        )}

        {hasActiveFilters && !showFilters && (
          <div className="flex flex-wrap gap-2">
            {statusFilter.map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 text-teal-700 text-xs font-medium rounded-lg"
              >
                {STATUS_OPTIONS.find((o) => o.value === s)?.label}
                <button
                  type="button"
                  onClick={() => toggleStatus(s)}
                  className="hover:text-teal-900"
                  aria-label={`Remove ${s} filter`}
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            {search && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-lg">
                “{search}”
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearch('');
                  }}
                  className="hover:text-gray-900"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      {patientsQuery.isPending ? (
        <RowsSkeleton rows={6} />
      ) : patientsQuery.isError ? (
        <div className="bg-white rounded-2xl border border-gray-100">
          <ErrorState
            variant="inline"
            description="We couldn’t load this clinic’s patients."
            error={patientsQuery.error}
            onRetry={() => patientsQuery.refetch()}
          />
        </div>
      ) : patients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-teal-600" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {hasActiveFilters
              ? 'No patients match your filters'
              : 'No patients yet'}
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'Try adjusting your search or filters.'
              : 'Patients will appear here once parents register and add their children, or when you register a walk-in.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 text-sm text-teal-600 hover:text-teal-700 font-medium"
            >
              Clear filters
            </button>
          ) : (
            canManageClinic && (
              <button
                type="button"
                onClick={() => setShowNewPatient(true)}
                className="mt-4 text-sm text-teal-600 hover:text-teal-700 font-medium"
              >
                Register a walk-in patient
              </button>
            )
          )}
        </div>
      ) : isIntakeView ? (
        /* Intake Queue — Card View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {patients.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <Link
                    href={`${base}/${p.id}`}
                    className="text-base font-semibold text-gray-900 hover:text-teal-700"
                  >
                    {patientFullName(p)}
                  </Link>
                  <p className="text-sm text-gray-500">
                    {calculateAge(p.dateOfBirth)} years old
                  </p>
                </div>
                <PatientStatusBadge status={p.clinicStatus} />
              </div>
              <div className="space-y-2 mb-4">
                {p.parent && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="font-medium">Parent:</span>
                    <span>{p.parent.name}</span>
                  </div>
                )}
                {p.parent?.email && (
                  <div className="text-sm text-gray-500 truncate">
                    {p.parent.email}
                  </div>
                )}
                {p.parent?.phone && (
                  <div className="text-sm text-gray-500">{p.parent.phone}</div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                  Registered {formatDateUS(p.createdAt)}
                </div>
                <div className="text-sm text-gray-500">
                  Screening:{' '}
                  {p.latestScreening
                    ? p.latestScreening.status.replace(/_/g, ' ').toLowerCase()
                    : 'Not started'}
                </div>
                {p.consentGranted === false && (
                  <div className="text-xs text-amber-700">
                    Awaiting guardian consent to open the record
                  </div>
                )}
              </div>
              {canManageClinic && (
                <button
                  type="button"
                  onClick={() =>
                    setAssignChild({ id: p.id, name: patientFullName(p) })
                  }
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-xl hover:bg-teal-700 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Assign & Create Case
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <caption className="sr-only">Patients</caption>
              <thead>
                <tr className="border-b border-gray-100">
                  {[
                    'Patient',
                    'Age',
                    'Parent / Guardian',
                    'Status',
                    'Therapist',
                    'Last Activity',
                    'Actions',
                  ].map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="text-left px-5 py-3.5 text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {patients.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`${base}/${p.id}`}
                        className="flex items-center gap-3 group"
                      >
                        <Avatar name={patientFullName(p)} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-gray-900 group-hover:text-teal-700">
                            {patientFullName(p)}
                          </p>
                          {p.conditions.length > 0 && (
                            <p className="text-xs text-gray-500 truncate max-w-[180px]">
                              {p.conditions.map((c) => c.type).join(', ')}
                            </p>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">
                      {calculateAge(p.dateOfBirth)}y
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm text-gray-900">
                        {p.parent?.name || '-'}
                      </p>
                      <p className="text-xs text-gray-500 truncate max-w-[180px]">
                        {p.parent?.email || ''}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <PatientStatusBadge status={p.clinicStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      {p.assignedTherapist ? (
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={p.assignedTherapist.name}
                            src={p.assignedTherapist.avatar || undefined}
                            size="sm"
                          />
                          <span className="text-sm text-gray-700">
                            {p.assignedTherapist.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-500">
                      {timeAgo(p.lastActivity)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`${base}/${p.id}`}
                          className="px-3 py-1.5 text-xs font-medium text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                        >
                          View
                        </Link>
                        {canManageClinic && !p.assignedTherapist && (
                          <button
                            type="button"
                            onClick={() =>
                              setAssignChild({
                                id: p.id,
                                name: patientFullName(p),
                              })
                            }
                            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                          >
                            Assign
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100">
              <p className="text-sm text-gray-500">
                Showing {(meta.page - 1) * meta.limit + 1}–
                {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={meta.page <= 1}
                  aria-label="Previous page"
                  className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                {pageWindow(meta.page, meta.totalPages).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    aria-current={meta.page === pageNum ? 'page' : undefined}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                      meta.page === pageNum
                        ? 'bg-teal-600 text-white'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                  disabled={meta.page >= meta.totalPages}
                  aria-label="Next page"
                  className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {assignChild && (
        <AssignTherapistModal
          facilityId={facilityId}
          childId={assignChild.id}
          childName={assignChild.name}
          open={!!assignChild}
          onOpenChange={(o) => !o && setAssignChild(null)}
        />
      )}
      <NewPatientModal
        facilityId={facilityId}
        open={showNewPatient}
        onOpenChange={setShowNewPatient}
      />
    </div>
  );
}

/** Up to five page numbers centred on the current page (the platform always showed 1–5). */
function pageWindow(current: number, total: number): number[] {
  const size = Math.min(5, total);
  let start = Math.max(1, current - 2);
  if (start + size - 1 > total) start = Math.max(1, total - size + 1);
  return Array.from({ length: size }, (_, i) => start + i);
}

export default function PatientsPageWithParams() {
  return (
    <Suspense fallback={<RowsSkeleton rows={6} />}>
      <PatientsPage />
    </Suspense>
  );
}
