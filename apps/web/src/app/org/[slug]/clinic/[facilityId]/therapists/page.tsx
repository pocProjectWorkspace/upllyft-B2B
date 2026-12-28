'use client';

import type { AvailabilityStatus, CredentialStatus } from '@upllyft-b2b/types';
import { Avatar } from '@upllyft-b2b/ui';
import {
  Calendar,
  CalendarDays,
  Filter,
  FolderOpen,
  Search,
  Star,
  Stethoscope,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AddTherapistModal } from '@/components/clinic/therapists/add-therapist-modal';
import {
  AvailabilityBadge,
  CredentialBadge,
} from '@/components/clinic/therapists/badges';
import { ErrorState } from '@/components/error-state';
import { RowsSkeleton } from '@/components/skeletons';
import { useClinicAccess } from '@/hooks/use-clinic-access';
import { useTherapistDirectory } from '@/hooks/use-clinic-therapists';

const CREDENTIAL_OPTIONS: { value: CredentialStatus; label: string }[] = [
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'EXPIRED', label: 'Expired' },
];
const AVAILABILITY_OPTIONS: { value: AvailabilityStatus; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'off', label: 'Off Today' },
];
const select =
  'w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500';

/**
 * Therapist directory, ported from the platform's `/clinic/therapists`: card grid
 * with debounced search and Specialty / Availability / Credential filters.
 */
export default function TherapistsPage() {
  const { slug, facilityId } = useParams<{
    slug: string;
    facilityId: string;
  }>();
  const { canManageClinic } = useClinicAccess(slug, facilityId);
  const base = `/org/${slug}/clinic/${facilityId}/therapists`;

  const [addOpen, setAddOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [credentialFilter, setCredentialFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const params = useMemo(
    () => ({
      search: search || undefined,
      specialty: specialtyFilter || undefined,
      availability: (availabilityFilter as AvailabilityStatus) || undefined,
      credentialStatus: (credentialFilter as CredentialStatus) || undefined,
    }),
    [search, specialtyFilter, availabilityFilter, credentialFilter],
  );
  const directory = useTherapistDirectory(facilityId, params);
  const therapists = directory.data ?? [];
  // Specialty options come from the loaded list, as on the platform.
  const allSpecialties = useMemo(
    () =>
      Array.from(new Set(therapists.flatMap((t) => t.specializations))).sort(),
    [therapists],
  );

  const clearFilters = () => {
    setSpecialtyFilter('');
    setAvailabilityFilter('');
    setCredentialFilter('');
    setSearchInput('');
    setSearch('');
  };
  const hasActiveFilters = !!(
    specialtyFilter ||
    availabilityFilter ||
    credentialFilter ||
    search
  );

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Therapists</h1>
          <p className="text-sm text-gray-500 mt-1">
            {therapists.length} therapist{therapists.length !== 1 ? 's' : ''}{' '}
            registered
          </p>
        </div>
        <div className="flex items-center gap-3">
          {canManageClinic && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors shadow-sm"
            >
              + Add Therapist
            </button>
          )}
          <Link
            href={`${base}/schedule`}
            className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white text-sm font-medium rounded-xl hover:bg-teal-700 transition-colors shadow-sm"
          >
            <CalendarDays className="w-4 h-4" aria-hidden="true" />
            View Schedule
          </Link>
        </div>
      </div>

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
              placeholder="Search therapists by name or email..."
              aria-label="Search therapists"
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
          </button>
        </div>

        {showFilters && (
          <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Filters</span>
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="f-specialty"
                  className="block text-xs font-medium text-gray-500 mb-1"
                >
                  Specialty
                </label>
                <select
                  id="f-specialty"
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className={select}
                >
                  <option value="">All specialties</option>
                  {allSpecialties.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="f-availability"
                  className="block text-xs font-medium text-gray-500 mb-1"
                >
                  Availability
                </label>
                <select
                  id="f-availability"
                  value={availabilityFilter}
                  onChange={(e) => setAvailabilityFilter(e.target.value)}
                  className={select}
                >
                  <option value="">All statuses</option>
                  {AVAILABILITY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="f-credential"
                  className="block text-xs font-medium text-gray-500 mb-1"
                >
                  Credential Status
                </label>
                <select
                  id="f-credential"
                  value={credentialFilter}
                  onChange={(e) => setCredentialFilter(e.target.value)}
                  className={select}
                >
                  <option value="">All credentials</option>
                  {CREDENTIAL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {hasActiveFilters && !showFilters && (
          <div className="flex flex-wrap gap-2">
            {[
              {
                value: specialtyFilter,
                label: specialtyFilter,
                clear: () => setSpecialtyFilter(''),
              },
              {
                value: availabilityFilter,
                label:
                  AVAILABILITY_OPTIONS.find(
                    (o) => o.value === availabilityFilter,
                  )?.label ?? '',
                clear: () => setAvailabilityFilter(''),
              },
              {
                value: credentialFilter,
                label:
                  CREDENTIAL_OPTIONS.find((o) => o.value === credentialFilter)
                    ?.label ?? '',
                clear: () => setCredentialFilter(''),
              },
            ]
              .filter((c) => c.value)
              .map((c) => (
                <span
                  key={c.label}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 text-teal-700 text-xs font-medium rounded-lg"
                >
                  {c.label}
                  <button
                    type="button"
                    onClick={c.clear}
                    className="hover:text-teal-900"
                    aria-label={`Remove ${c.label} filter`}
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

      {directory.isPending ? (
        <RowsSkeleton rows={6} />
      ) : directory.isError ? (
        <div className="bg-white rounded-2xl border border-gray-100">
          <ErrorState
            variant="inline"
            description="We couldn’t load this clinic’s therapists."
            error={directory.error}
            onRetry={() => directory.refetch()}
          />
        </div>
      ) : therapists.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Stethoscope className="w-8 h-8 text-teal-600" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {hasActiveFilters
              ? 'No therapists match your filters'
              : 'No therapists yet'}
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'Try adjusting your search or filters.'
              : 'Therapists will appear here once they create their profiles.'}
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
                onClick={() => setAddOpen(true)}
                className="mt-4 text-sm text-teal-600 hover:text-teal-700 font-medium"
              >
                Add a therapist
              </button>
            )
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {therapists.map((t) => (
            <Link
              key={t.id}
              href={`${base}/${t.id}`}
              className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start gap-3 mb-3">
                <Avatar
                  name={t.name || 'Therapist'}
                  src={t.avatar || undefined}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-base font-semibold text-gray-900 group-hover:text-teal-700 truncate">
                    {t.name || 'Unnamed Therapist'}
                  </p>
                  <p className="text-sm text-gray-500 truncate">
                    {t.title || t.email}
                  </p>
                  <AvailabilityBadge status={t.availabilityStatus} />
                </div>
                <CredentialBadge status={t.credentialStatus} />
              </div>

              {t.specializations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {t.specializations.slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 bg-teal-50 text-teal-700 text-xs font-medium rounded-md"
                    >
                      {s}
                    </span>
                  ))}
                  {t.specializations.length > 3 && (
                    <span className="px-2 py-0.5 bg-gray-50 text-gray-500 text-xs rounded-md">
                      +{t.specializations.length - 3}
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-100">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-sm font-semibold text-gray-900">
                    <FolderOpen
                      className="w-3.5 h-3.5 text-gray-400"
                      aria-hidden="true"
                    />
                    {t.activeCaseCount}
                  </div>
                  <p className="text-xs text-gray-500">Cases</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-sm font-semibold text-gray-900">
                    <Calendar
                      className="w-3.5 h-3.5 text-gray-400"
                      aria-hidden="true"
                    />
                    {t.todayAppointments}
                  </div>
                  <p className="text-xs text-gray-500">Today</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-sm font-semibold text-gray-900">
                    <Star
                      className="w-3.5 h-3.5 text-amber-400"
                      aria-hidden="true"
                    />
                    {t.overallRating > 0 ? t.overallRating.toFixed(1) : '-'}
                  </div>
                  <p className="text-xs text-gray-500">Rating</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <AddTherapistModal
        facilityId={facilityId}
        open={addOpen}
        onOpenChange={setAddOpen}
      />
    </div>
  );
}
