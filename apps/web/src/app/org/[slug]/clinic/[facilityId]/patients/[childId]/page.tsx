'use client';

import { getApiErrorMessage, getApiErrorStatus } from '@upllyft-b2b/api-client';
import {
  CLINIC_STATUSES,
  isPlatformAdmin,
  type ClinicStatus,
} from '@upllyft-b2b/types';
import {
  Avatar,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  useToast,
} from '@upllyft-b2b/ui';
import {
  Activity,
  ArrowLeft,
  Brain,
  Briefcase,
  ChevronDown,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { AssignTherapistModal } from '@/components/clinic/patients/assign-therapist-modal';
import { ConsentPanel } from '@/components/clinic/patients/consent-panel';
import {
  CaseIepTab,
  DemographicsTab,
  OutcomesTab,
  ScreeningTab,
} from '@/components/clinic/patients/patient-tabs';
import { PatientStatusBadge } from '@/components/clinic/patient-status-badge';
import { ErrorState } from '@/components/error-state';
import { DetailSkeleton } from '@/components/skeletons';
import { useClinicAccess } from '@/hooks/use-clinic-access';
import {
  usePatientDetail,
  usePatientOutcome,
  useUpdatePatientStatus,
} from '@/hooks/use-clinic-patients';
import { patientFullName } from '@/lib/api/clinic-patients';
import { calculateAge, formatDateUS } from '@/lib/clinic-format';

const TABS = [
  { key: 'demographics', label: 'Demographics', icon: User },
  { key: 'case_iep', label: 'Case & IEP', icon: Briefcase },
  { key: 'outcomes', label: 'Outcomes', icon: Activity },
  { key: 'screening', label: 'Screening', icon: Brain },
] as const;
type TabKey = (typeof TABS)[number]['key'];

/** Patient detail, ported from the platform's `/clinic/patients/[id]`. */
export default function PatientDetailPage() {
  const { slug, facilityId, childId } = useParams<{
    slug: string;
    facilityId: string;
    childId: string;
  }>();
  const { toast } = useToast();
  const { canManageClinic, user } = useClinicAccess(slug, facilityId);
  const [activeTab, setActiveTab] = useState<TabKey>('demographics');
  const [assignOpen, setAssignOpen] = useState(false);
  const listHref = `/org/${slug}/clinic/${facilityId}/patients`;

  const patientQuery = usePatientDetail(facilityId, childId);
  const outcome = usePatientOutcome(
    facilityId,
    childId,
    activeTab === 'outcomes',
  );
  const updateStatus = useUpdatePatientStatus(facilityId, childId);

  if (patientQuery.isPending) return <DetailSkeleton bare />;

  if (patientQuery.isError) {
    const status = getApiErrorStatus(patientQuery.error);
    const locked = status === 403;
    return (
      <div className="max-w-4xl mx-auto py-10 flex justify-center">
        <ErrorState
          title={
            locked
              ? 'This record is locked'
              : status === 404
                ? 'Patient not found'
                : 'We couldn’t load this patient'
          }
          description={
            locked
              ? getApiErrorMessage(
                  patientQuery.error,
                  'The guardian has not yet granted this clinic consent to open the record.',
                )
              : status === 404
                ? 'They may not be a patient of this clinic.'
                : undefined
          }
          error={locked || status === 404 ? undefined : patientQuery.error}
          onRetry={locked ? undefined : () => patientQuery.refetch()}
          homeHref={listHref}
          homeLabel="Back to patients"
        />
      </div>
    );
  }

  const patient = patientQuery.data;
  const name = patientFullName(patient);
  // The consent API is ADMIN/THERAPIST-role only on the platform.
  const canSendConsent =
    isPlatformAdmin(user?.role) || user?.role === 'THERAPIST';

  const changeStatus = (status: ClinicStatus) =>
    updateStatus.mutate(status, {
      onError: (err) =>
        toast({
          title: getApiErrorMessage(err, 'Could not change the status'),
          variant: 'destructive',
        }),
    });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link
        href={listHref}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to patients
      </Link>

      {/* Patient Header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <Avatar name={name} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-gray-900">{name}</h1>
              {patient.nickname && (
                <span className="text-sm text-gray-500">
                  ({patient.nickname})
                </span>
              )}
              {canManageClinic ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1"
                      aria-label="Change status"
                      disabled={updateStatus.isPending}
                    >
                      <PatientStatusBadge status={patient.clinicStatus} />
                      <ChevronDown
                        className="w-3 h-3 text-gray-400"
                        aria-hidden="true"
                      />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-36">
                    {CLINIC_STATUSES.map((s) => (
                      <DropdownMenuItem
                        key={s}
                        onSelect={() => changeStatus(s)}
                        className={
                          patient.clinicStatus === s
                            ? 'text-teal-700 font-medium'
                            : undefined
                        }
                      >
                        {s.replace(/_/g, ' ')}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <PatientStatusBadge status={patient.clinicStatus} />
              )}
            </div>
            <p className="text-sm text-gray-500">
              {calculateAge(patient.dateOfBirth)} &middot; {patient.gender}{' '}
              &middot; Registered {formatDateUS(patient.createdAt)}
            </p>
            {patient.parent && (
              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-600">
                <span className="flex items-center gap-1.5">
                  <User
                    className="w-3.5 h-3.5 text-gray-400"
                    aria-hidden="true"
                  />
                  {patient.parent.name}
                  {patient.parentProfile?.relationshipToChild && (
                    <span className="text-gray-400">
                      ({patient.parentProfile.relationshipToChild})
                    </span>
                  )}
                  {patient.parent.onPlatform === false && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-700">
                      <Lock className="w-3 h-3" aria-hidden="true" /> not on
                      Upllyft yet
                    </span>
                  )}
                </span>
                {patient.parent.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail
                      className="w-3.5 h-3.5 text-gray-400"
                      aria-hidden="true"
                    />
                    {patient.parent.email}
                  </span>
                )}
                {patient.parent.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone
                      className="w-3.5 h-3.5 text-gray-400"
                      aria-hidden="true"
                    />
                    {patient.parent.phone}
                  </span>
                )}
              </div>
            )}
          </div>
          {canManageClinic && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAssignOpen(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-xl hover:bg-teal-700"
              >
                Assign Therapist
              </button>
            </div>
          )}
        </div>
      </div>

      {patient.parent && (
        <ConsentPanel
          parentUserId={patient.parent.id}
          childId={patient.id}
          childName={name}
          parentName={patient.parent.name}
          parentEmail={patient.parent.email}
          canSend={canSendConsent}
        />
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav
          className="flex gap-1 overflow-x-auto"
          role="tablist"
          aria-label="Patient sections"
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div
        className="bg-white rounded-2xl border border-gray-100 p-6"
        role="tabpanel"
      >
        {activeTab === 'demographics' && <DemographicsTab patient={patient} />}
        {activeTab === 'case_iep' && <CaseIepTab cases={patient.cases} />}
        {activeTab === 'outcomes' && (
          <OutcomesTab
            data={outcome.data ?? null}
            isLoading={outcome.isPending}
            isError={outcome.isError}
            onRetry={() => outcome.refetch()}
          />
        )}
        {activeTab === 'screening' && (
          <ScreeningTab assessments={patient.assessments} />
        )}
      </div>

      <AssignTherapistModal
        facilityId={facilityId}
        childId={patient.id}
        childName={name}
        open={assignOpen}
        onOpenChange={setAssignOpen}
      />
    </div>
  );
}
