'use client';

import { APP_URLS, getApiErrorStatus } from '@upllyft-b2b/api-client';
import { isPlatformAdmin } from '@upllyft-b2b/types';
import { Avatar, Skeleton } from '@upllyft-b2b/ui';
import {
  Activity,
  ArrowLeft,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Globe,
  Mail,
  Phone,
  ShieldCheck,
  Star,
  Tag,
  Users,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { CredentialBadge } from '@/components/clinic/therapists/badges';
import { CredentialDocuments } from '@/components/clinic/therapists/credential-documents';
import {
  DAY_OPTIONS,
  EditScheduleModal,
} from '@/components/clinic/therapists/edit-schedule-modal';
import { EditSessionTypesModal } from '@/components/clinic/therapists/edit-session-types-modal';
import { LicenceForm } from '@/components/clinic/therapists/licence-form';
import { ErrorState } from '@/components/error-state';
import { DetailSkeleton, RowsSkeleton } from '@/components/skeletons';
import { useClinicAccess } from '@/hooks/use-clinic-access';
import {
  useTherapistDetail,
  useTherapistSessionTypes,
  useTherapistWeekSchedule,
} from '@/hooks/use-clinic-therapists';
import {
  bookingStatusColor,
  calculateAge,
  formatDateUS,
  formatTime12,
  getWeekDates,
  sameDay,
  toDateInput,
} from '@/lib/clinic-format';

const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TABS: {
  key: 'caseload' | 'schedule' | 'sessions' | 'credentials';
  label: string;
  icon: LucideIcon;
}[] = [
  { key: 'caseload', label: 'Caseload', icon: FolderOpen },
  { key: 'schedule', label: 'Schedule', icon: Calendar },
  { key: 'sessions', label: 'Session Types', icon: Tag },
  { key: 'credentials', label: 'Credentials', icon: ShieldCheck },
];
type Tab = (typeof TABS)[number]['key'];
const th =
  'text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider';

/** Booking pages live on the hub; the platform linked to `/booking/bookings/:id` there. */
const bookingHref = (id: string) => `${APP_URLS.main}/booking/bookings/${id}`;

/** Therapist detail, ported from the platform's `/clinic/therapists/[id]`. */
export default function TherapistDetailPage() {
  const { slug, facilityId, therapistId } = useParams<{
    slug: string;
    facilityId: string;
    therapistId: string;
  }>();
  const { canManageClinic, facility, user } = useClinicAccess(slug, facilityId);
  const listHref = `/org/${slug}/clinic/${facilityId}/therapists`;
  const [activeTab, setActiveTab] = useState<Tab>('caseload');
  const [editScheduleOpen, setEditScheduleOpen] = useState(false);
  const [editSessionTypesOpen, setEditSessionTypesOpen] = useState(false);
  const [weekRef, setWeekRef] = useState(() => new Date());

  const detail = useTherapistDetail(facilityId, therapistId);
  const weekDates = getWeekDates(weekRef);
  const weekRange = {
    startDate: toDateInput(weekDates[0]),
    endDate: toDateInput(weekDates[6]),
  };
  const week = useTherapistWeekSchedule(
    facilityId,
    therapistId,
    weekRange,
    activeTab === 'schedule',
  );
  const sessionTypes = useTherapistSessionTypes(
    facilityId,
    detail.data?.userId ?? '',
    activeTab === 'sessions',
  );

  if (detail.isPending) return <DetailSkeleton bare />;
  if (detail.isError) {
    const notFound = getApiErrorStatus(detail.error) === 404;
    return (
      <div className="max-w-4xl mx-auto py-10 flex justify-center">
        <ErrorState
          title={
            notFound ? 'Therapist not found' : 'We couldn’t load this therapist'
          }
          description={
            notFound ? 'They may not be on this clinic’s staff.' : undefined
          }
          error={notFound ? undefined : detail.error}
          onRetry={notFound ? undefined : () => detail.refetch()}
          homeHref={listHref}
          homeLabel="Back to directory"
        />
      </div>
    );
  }

  const t = detail.data;
  const weekAppointments = week.data ?? [];
  // The platform takes the currency from its deployment-wide region; the facility's
  // emirate is the only locale signal this app has for a clinic.
  const defaultCurrency = facility.data?.emirate ? 'AED' : 'INR';

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <Link
        href={listHref}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to therapists
      </Link>

      {/* Profile Header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          <Avatar
            name={t.name || 'Therapist'}
            src={t.avatar || undefined}
            size="lg"
          />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-gray-900">
                {t.name || 'Unnamed Therapist'}
              </h1>
              <CredentialBadge status={t.credentialStatus} size="md" />
            </div>
            <p className="text-sm text-gray-500 mb-3">
              {t.title || 'Therapist'}
            </p>
            {t.specializations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {t.specializations.map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 bg-teal-50 text-teal-700 text-xs font-medium rounded-md"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
              {t.email && (
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.email}
                </span>
              )}
              {t.phone && (
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.phone}
                </span>
              )}
              {t.yearsExperience != null && (
                <span className="flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.yearsExperience}y experience
                </span>
              )}
              {t.languages.length > 0 && (
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.languages.join(', ')}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                Joined {formatDateUS(t.joinedAt)}
              </span>
            </div>
          </div>
          <div className="text-center">
            <div className="flex items-center gap-1 text-lg font-bold text-gray-900">
              <Star className="w-5 h-5 text-amber-400" aria-hidden="true" />
              {t.overallRating > 0 ? t.overallRating.toFixed(1) : '-'}
            </div>
            <p className="text-xs text-gray-500">{t.totalRatings} reviews</p>
          </div>
        </div>
      </div>

      {/* Performance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: Activity,
            tile: 'bg-teal-50 text-teal-600',
            value: t.performance.sessionsThisMonth,
            label: 'Sessions this month',
          },
          {
            icon: Calendar,
            tile: 'bg-blue-50 text-blue-600',
            value: t.performance.avgSessionsPerWeek,
            label: 'Avg sessions / week',
          },
          {
            icon: Users,
            tile: 'bg-purple-50 text-purple-600',
            value: t.performance.activeCases,
            label: 'Active cases',
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-xl border border-gray-100 p-4"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.tile}`}
              >
                <s.icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div
          className="flex gap-6 overflow-x-auto"
          role="tablist"
          aria-label="Therapist sections"
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? 'text-teal-600 border-teal-600'
                  : 'text-gray-500 border-transparent hover:text-gray-700'
              }`}
            >
              <tab.icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'caseload' && (
        <div
          className="bg-white rounded-2xl border border-gray-100 overflow-hidden"
          role="tabpanel"
        >
          {t.caseload.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                <FolderOpen
                  className="w-6 h-6 text-gray-400"
                  aria-hidden="true"
                />
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">
                No active cases
              </h3>
              <p className="text-xs text-gray-500">
                This therapist has no active cases assigned.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <caption className="sr-only">Caseload</caption>
                <thead>
                  <tr className="border-b border-gray-100">
                    {[
                      'Patient',
                      'Case #',
                      'Diagnosis',
                      'Status',
                      'Last Session',
                      'Opened',
                    ].map((h) => (
                      <th key={h} scope="col" className={th}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {t.caseload.map((c) => (
                    <tr
                      key={c.caseId}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <Link
                          href={`/org/${slug}/clinic/${facilityId}/patients/${c.patient.id}`}
                          className="group"
                        >
                          <p className="text-sm font-medium text-gray-900 group-hover:text-teal-700">
                            {c.patient.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {calculateAge(c.patient.dateOfBirth)}y old
                          </p>
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600 font-mono">
                        {c.caseNumber}
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">
                        {c.diagnosis || '-'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-md border ${
                            c.patient.clinicStatus === 'ACTIVE'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : 'bg-gray-50 text-gray-600 border-gray-200'
                          }`}
                        >
                          {c.patient.clinicStatus}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-500">
                        {c.lastSession
                          ? formatDateUS(c.lastSession.scheduledAt)
                          : 'None'}
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-500">
                        {formatDateUS(c.openedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'schedule' && (
        <div className="space-y-4" role="tabpanel">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setWeekRef(
                  (d) =>
                    new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7),
                )
              }
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-medium text-gray-700">
              {weekDates[0].toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })}
              {' - '}
              {weekDates[6].toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <button
              type="button"
              onClick={() =>
                setWeekRef(
                  (d) =>
                    new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7),
                )
              }
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              aria-label="Next week"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {week.isPending ? (
            <Skeleton className="h-72 rounded-2xl" />
          ) : week.isError ? (
            <div className="bg-white rounded-2xl border border-gray-100">
              <ErrorState
                variant="inline"
                description="Couldn’t load this week."
                error={week.error}
                onRetry={() => week.refetch()}
              />
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="grid grid-cols-7 border-b border-gray-100">
                {weekDates.map((date, i) => {
                  const isToday = sameDay(date, new Date());
                  const count = weekAppointments.filter((a) =>
                    sameDay(new Date(a.startDateTime), date),
                  ).length;
                  return (
                    <div
                      key={i}
                      className={`p-3 text-center border-r border-gray-100 last:border-r-0 ${isToday ? 'bg-teal-50/50' : ''}`}
                    >
                      <p className="text-xs font-medium text-gray-500">
                        {SHORT_DAY_NAMES[i]}
                      </p>
                      <p
                        className={`text-lg font-semibold ${isToday ? 'text-teal-600' : 'text-gray-900'}`}
                      >
                        {date.getDate()}
                      </p>
                      {count > 0 && (
                        <p className="text-xs text-teal-600 font-medium mt-1">
                          {count} appt{count !== 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="divide-y divide-gray-50">
                {weekAppointments.length === 0 ? (
                  <div className="p-8 text-center">
                    <Calendar
                      className="w-8 h-8 text-gray-300 mx-auto mb-2"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-gray-500">
                      No appointments this week
                    </p>
                  </div>
                ) : (
                  weekAppointments.map((a) => (
                    <a
                      key={a.id}
                      href={bookingHref(a.id)}
                      className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50/50 transition-colors"
                    >
                      <div className="w-16 text-center">
                        <p className="text-xs text-gray-500">
                          {new Date(a.startDateTime).toLocaleDateString(
                            'en-US',
                            { weekday: 'short' },
                          )}
                        </p>
                        <p className="text-sm font-medium text-gray-900">
                          {formatTime12(a.startDateTime)}
                        </p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {a.patient?.name || 'Unknown Patient'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {a.sessionType || 'Session'}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-md border ${bookingStatusColor(a.status)}`}
                      >
                        {a.status.replace(/_/g, ' ')}
                      </span>
                    </a>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="space-y-4" role="tabpanel">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900">
              Session Types &amp; Pricing
            </h3>
            {canManageClinic && (
              <button
                type="button"
                onClick={() => setEditSessionTypesOpen(true)}
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 hover:underline"
              >
                Edit Session Types
              </button>
            )}
          </div>
          {sessionTypes.isPending ? (
            <RowsSkeleton rows={3} />
          ) : sessionTypes.isError ? (
            <div className="bg-white rounded-2xl border border-gray-100">
              <ErrorState
                variant="inline"
                description="Couldn’t load the session types."
                error={sessionTypes.error}
                onRetry={() => sessionTypes.refetch()}
              />
            </div>
          ) : sessionTypes.data.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Tag className="w-6 h-6 text-gray-400" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">
                No session types
              </h3>
              <p className="text-xs text-gray-500">
                {canManageClinic
                  ? 'Click "Edit Session Types" to add session types and pricing.'
                  : 'None set up yet.'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <caption className="sr-only">Session types</caption>
                  <thead>
                    <tr className="border-b border-gray-100">
                      {[
                        'Name',
                        'Duration',
                        'Default Price',
                        'Override Price',
                        'Currency',
                      ].map((h) => (
                        <th key={h} scope="col" className={th}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {sessionTypes.data.map((st) => {
                      const pricing = st.sessionPricing?.[0];
                      return (
                        <tr
                          key={st.id}
                          className="hover:bg-gray-50/50 transition-colors"
                        >
                          <td className="px-5 py-3">
                            <p className="text-sm font-medium text-gray-900">
                              {st.name}
                            </p>
                            {st.description && (
                              <p className="text-xs text-gray-500 mt-0.5">
                                {st.description}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-600">
                            {st.duration} min
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-600">
                            {st.defaultPrice.toFixed(2)}
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-600">
                            {pricing ? pricing.price.toFixed(2) : '-'}
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-600">
                            {st.currency}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'credentials' && (
        <div
          className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5"
          role="tabpanel"
        >
          <h3 className="text-base font-semibold text-gray-900">
            Credential Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="block text-xs font-medium text-gray-500 mb-1">
                Credential Status
              </p>
              <CredentialBadge status={t.credentialStatus} size="md" />
            </div>
            <div>
              <p className="block text-xs font-medium text-gray-500 mb-1">
                Licence Number
              </p>
              <p className="text-sm text-gray-900 font-mono">
                {t.licenceNumber || 'Not provided'}
              </p>
            </div>
            <div>
              <p className="block text-xs font-medium text-gray-500 mb-1">
                Licence Expiry
              </p>
              <p className="text-sm text-gray-900">
                {t.licenceExpiry
                  ? formatDateUS(t.licenceExpiry)
                  : 'Not provided'}
              </p>
            </div>
            <div>
              <p className="block text-xs font-medium text-gray-500 mb-1">
                Professional Credentials
              </p>
              {t.credentials.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {t.credentials.map((c) => (
                    <span
                      key={c}
                      className="px-2 py-0.5 bg-green-50 text-green-700 text-xs font-medium rounded-md"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">None listed</p>
              )}
            </div>
          </div>

          {canManageClinic && (
            <div className="pt-5 border-t border-gray-100">
              <h3 className="text-base font-semibold text-gray-900 mb-1">
                Verify Licence
              </h3>
              <p className="text-xs text-gray-500 mb-3">
                A therapist can be assigned to cases only while their licence is
                verified and unexpired.
              </p>
              <LicenceForm
                key={t.credentialStatus + (t.licenceExpiry ?? '')}
                facilityId={facilityId}
                therapist={t}
              />
            </div>
          )}

          <div className="pt-5 border-t border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-900">
                Weekly Availability
              </h3>
              {canManageClinic && (
                <button
                  type="button"
                  onClick={() => setEditScheduleOpen(true)}
                  className="text-xs font-semibold text-teal-600 hover:text-teal-700 hover:underline"
                >
                  Edit Schedule
                </button>
              )}
            </div>
            {t.availability.length === 0 ? (
              <p className="text-sm text-gray-500">No availability set</p>
            ) : (
              <div className="space-y-2">
                {t.availability.map((a, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="w-24 font-medium text-gray-700">
                      {DAY_OPTIONS[a.dayOfWeek]?.label ?? '—'}
                    </span>
                    <span className="text-gray-500">
                      {a.startTime} - {a.endTime}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-gray-100">
            <CredentialDocuments
              therapistId={t.id}
              canManage={isPlatformAdmin(user?.role)}
            />
          </div>
        </div>
      )}

      <EditScheduleModal
        facilityId={facilityId}
        therapistId={t.id}
        therapistUserId={t.userId}
        initialAvailability={t.availability}
        open={editScheduleOpen}
        onOpenChange={setEditScheduleOpen}
      />
      <EditSessionTypesModal
        facilityId={facilityId}
        therapistUserId={t.userId}
        defaultCurrency={defaultCurrency}
        open={editSessionTypesOpen}
        onOpenChange={setEditSessionTypesOpen}
      />
    </div>
  );
}
