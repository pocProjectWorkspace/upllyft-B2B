'use client';

import type {
  PatientAssessment,
  PatientCase,
  PatientDetail,
  PatientOutcomeDetail,
} from '@upllyft-b2b/types';
import { Avatar } from '@upllyft-b2b/ui';
import {
  Award,
  Brain,
  Briefcase,
  Printer,
  Target,
  type LucideIcon,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { RowsSkeleton } from '@/components/skeletons';
import { formatDateUS } from '@/lib/clinic-format';

export const DOMAIN_LABELS: Record<string, string> = {
  motor: 'Motor',
  language: 'Language',
  social: 'Social',
  cognitive: 'Cognitive',
  adaptive: 'Adaptive',
  sensory: 'Sensory',
};
export const DOMAIN_COLORS: Record<string, string> = {
  motor: '#0d9488',
  language: '#7c3aed',
  social: '#2563eb',
  cognitive: '#d97706',
  adaptive: '#059669',
  sensory: '#dc2626',
};
const domainLabel = (d: string) => DOMAIN_LABELS[d.toLowerCase()] ?? d;
const domainColor = (d: string) => DOMAIN_COLORS[d.toLowerCase()] ?? '#6b7280';

// recharts stays out of the first-load bundle (CLAUDE.md: heavy client-only widgets via next/dynamic).
const ScreeningChart = dynamic(
  () => import('./screening-chart').then((m) => m.ScreeningChart),
  {
    ssr: false,
    loading: () => <RowsSkeleton rows={3} />,
  },
);

/* ------------------------------------------------------------------ */

export function TabEmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center py-10">
      <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
        <Icon className="w-6 h-6 text-gray-400" aria-hidden="true" />
      </div>
      <h4 className="text-sm font-semibold text-gray-900 mb-1">{title}</h4>
      <p className="text-sm text-gray-500 max-w-sm mx-auto">{description}</p>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">
        {label}
      </dt>
      <dd className="text-sm text-gray-900 mt-0.5">{value}</dd>
    </div>
  );
}
const yesNo = (v: boolean | null | undefined) =>
  v === null || v === undefined ? null : v ? 'Yes' : 'No';

/* ------------------------------------------------------------------ */

export function DemographicsTab({ patient }: { patient: PatientDetail }) {
  const d = patient.demographics;
  const h = patient.health;
  const showHealth =
    h.conditions.length > 0 ||
    h.diagnosisStatus ||
    h.developmentalConcerns ||
    h.delayedMilestones !== null ||
    h.takingMedications !== null;
  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          Personal Information
        </h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          <Row
            label="Date of Birth"
            value={formatDateUS(patient.dateOfBirth)}
          />
          <Row label="Gender" value={patient.gender} />
          <Row label="Nationality" value={d.nationality} />
          <Row label="Primary Language" value={d.primaryLanguage} />
          <Row label="City" value={d.city} />
          <Row label="State" value={d.state} />
          <Row label="Address" value={d.address} />
          <Row label="School Type" value={d.schoolType} />
          <Row label="Grade" value={d.grade} />
          <Row label="School" value={d.currentSchool} />
        </dl>
      </section>

      {showHealth && (
        <section>
          <h3 className="text-base font-semibold text-gray-900 mb-3">
            Health &amp; Development
          </h3>
          {h.conditions.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {h.conditions.map((c, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-medium rounded-lg"
                >
                  {c.conditionType}
                  {c.severity ? ` (${c.severity})` : ''}
                </span>
              ))}
            </div>
          )}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
            <Row label="Diagnosis Status" value={h.diagnosisStatus} />
            <Row
              label="Developmental Concerns"
              value={h.developmentalConcerns}
            />
            <Row
              label="Delayed Milestones"
              value={yesNo(h.delayedMilestones)}
            />
            <Row label="Delayed Details" value={h.delayedMilestonesDetails} />
            <Row
              label="Taking Medications"
              value={yesNo(h.takingMedications)}
            />
            <Row label="Medication Details" value={h.medicationDetails} />
          </dl>
        </section>
      )}

      {patient.parentProfile && (
        <section>
          <h3 className="text-base font-semibold text-gray-900 mb-3">
            Parent / Guardian
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
            <Row label="Name" value={patient.parentProfile.fullName} />
            <Row
              label="Relationship"
              value={patient.parentProfile.relationshipToChild}
            />
            <Row label="Phone" value={patient.parentProfile.phoneNumber} />
            <Row
              label="Alt Phone"
              value={patient.parentProfile.alternatePhone}
            />
            <Row label="Email" value={patient.parentProfile.email} />
          </dl>
        </section>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function ScreeningTab({
  assessments,
}: {
  assessments: PatientAssessment[];
}) {
  if (assessments.length === 0) {
    return (
      <TabEmptyState
        icon={Brain}
        title="No screenings yet"
        description="Developmental screenings completed by the family or the clinic appear here."
      />
    );
  }
  return (
    <div className="space-y-4">
      {assessments.map((a) => (
        <div key={a.id} className="border border-gray-100 rounded-xl p-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Assessment {formatDateUS(a.completedAt ?? a.createdAt)}
              </p>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  a.status === 'COMPLETED'
                    ? 'bg-green-50 text-green-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {a.status.replace(/_/g, ' ')}
              </span>
            </div>
            {a.overallScore !== null && (
              <p className="text-lg font-bold text-gray-900">
                {Math.round(a.overallScore)}%
              </p>
            )}
          </div>
          {a.domainScores && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(a.domainScores).map(([domain, score]) => {
                const flagged = a.flaggedDomains
                  .map((f) => f.toLowerCase())
                  .includes(domain.toLowerCase());
                return (
                  <div
                    key={domain}
                    className={`p-3 rounded-lg ${flagged ? 'bg-red-50 border border-red-100' : 'bg-gray-50'}`}
                  >
                    <p className="text-xs text-gray-500">
                      {domainLabel(domain)}
                    </p>
                    <p
                      className={`text-sm font-semibold ${flagged ? 'text-red-600' : 'text-gray-900'}`}
                    >
                      {Math.round(score)}%
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

const CASE_STATUS: Record<string, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  ON_HOLD: 'bg-amber-100 text-amber-800 border border-amber-200',
};
const GOAL_STATUS: Record<string, string> = {
  ACHIEVED: 'bg-emerald-100 text-emerald-800',
  IN_PROGRESS: 'bg-teal-100 text-teal-800',
  NOT_STARTED: 'bg-gray-100 text-gray-600',
  DISCONTINUED: 'bg-red-100 text-red-800',
};
const ATTENDANCE: Record<string, string> = {
  PRESENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  NO_SHOW: 'bg-red-50 text-red-700 border-red-200',
};

export function CaseIepTab({
  cases,
  trackingHref,
}: {
  cases: PatientCase[];
  trackingHref?: (caseNumber: string) => string;
}) {
  if (cases.length === 0) {
    return (
      <TabEmptyState
        icon={Briefcase}
        title="No cases"
        description="Cases will appear here once a therapist is assigned."
      />
    );
  }
  return (
    <div className="space-y-6">
      {cases.map((c) => {
        const goals = c.ieps?.flatMap((iep) => iep.goals) ?? [];
        return (
          <div
            key={c.id}
            className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="bg-gray-50 p-5 border-b border-gray-200 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">
                    {c.caseNumber}
                  </h3>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase ${
                      CASE_STATUS[c.status] ??
                      'bg-red-100 text-red-800 border border-red-200'
                    }`}
                  >
                    {c.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Opened {formatDateUS(c.openedAt)}
                </p>
                {c.diagnosis && (
                  <span className="mt-2 inline-block px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-medium rounded-lg">
                    {c.diagnosis}
                  </span>
                )}
              </div>
              {c.primaryTherapist && (
                <div className="flex flex-col sm:items-end gap-1.5 p-3 bg-white rounded-xl border border-gray-200 shadow-sm min-w-[200px]">
                  <p className="text-xs font-medium text-gray-500 uppercase">
                    Primary Therapist
                  </p>
                  <div className="flex items-center gap-2">
                    <Avatar
                      name={c.primaryTherapist.name}
                      src={c.primaryTherapist.avatar ?? undefined}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {c.primaryTherapist.name}
                      </p>
                      {c.primaryTherapist.specialization.length > 0 && (
                        <p className="text-xs text-gray-500">
                          {c.primaryTherapist.specialization.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 space-y-8 bg-white">
              <section>
                <h4 className="flex items-center gap-2 text-sm font-black text-gray-900 mb-4 border-b border-gray-100 pb-2 uppercase tracking-wide">
                  <Target
                    className="w-4 h-4 text-teal-600"
                    aria-hidden="true"
                  />
                  Action Plan &amp; Goals
                  <span className="ml-auto text-xs font-medium text-gray-500 normal-case">
                    {c.goalCount} goal{c.goalCount === 1 ? '' : 's'}
                  </span>
                </h4>
                {goals.length === 0 ? (
                  <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl py-6 px-4 text-center text-sm text-gray-500">
                    {c.goalCount > 0
                      ? 'Goals are managed in the case workspace on Upllyft.'
                      : 'No active goals found.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {goals.map((g) => (
                      <div
                        key={g.id}
                        className="p-4 bg-white border border-gray-200 hover:border-teal-300 rounded-xl shadow-sm hover:shadow-md transition-all"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span
                              className="text-xs font-medium px-2 py-0.5 rounded-lg"
                              style={{
                                background: `${domainColor(g.domain)}20`,
                                color: domainColor(g.domain),
                              }}
                            >
                              {domainLabel(g.domain)}
                            </span>
                            <p className="text-sm text-gray-900 mt-2">
                              {g.goalText}
                            </p>
                            {g.targetDate && (
                              <p className="text-xs text-gray-500 mt-1">
                                Target {formatDateUS(g.targetDate)}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-medium ${GOAL_STATUS[g.status] ?? 'bg-gray-100 text-gray-600'}`}
                            >
                              {g.status.replace(/_/g, ' ')}
                            </span>
                            {g.currentProgress !== null && (
                              <span className="text-sm font-black text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                                {g.currentProgress}%
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h4 className="flex items-center gap-2 text-sm font-black text-gray-900 mb-4 border-b border-gray-100 pb-2 uppercase tracking-wide">
                  <Briefcase
                    className="w-4 h-4 text-teal-600"
                    aria-hidden="true"
                  />
                  Recent Sessions
                  {trackingHref && (
                    <a
                      href={trackingHref(c.caseNumber)}
                      className="ml-auto text-xs font-medium text-teal-600 hover:text-teal-700 normal-case"
                    >
                      View full history →
                    </a>
                  )}
                </h4>
                {c.sessions.length === 0 ? (
                  <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl py-6 px-4 text-center text-sm text-gray-500">
                    No sessions recorded yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {c.sessions.map((s) => {
                      const date = new Date(s.scheduledAt);
                      return (
                        <div
                          key={s.id}
                          className="group flex items-center gap-3 p-3 bg-gray-50 hover:bg-white rounded-xl border border-gray-200 hover:border-teal-300 hover:shadow-sm transition-all"
                        >
                          <div className="bg-white p-2 rounded-xl border border-gray-200 text-center min-w-[3.5rem] shadow-sm">
                            <p className="text-[10px] font-medium text-gray-500 uppercase">
                              {date.toLocaleDateString('en-US', {
                                month: 'short',
                              })}
                            </p>
                            <p className="text-lg font-bold text-gray-900 leading-tight">
                              {date.getDate()}
                            </p>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {s.sessionType ?? 'Session'}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {s.therapist?.name ?? 'Unassigned'}
                              {s.noteFormat ? ` · ${s.noteFormat} note` : ''}
                            </p>
                          </div>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium border ${
                              ATTENDANCE[s.attendanceStatus] ??
                              'bg-white text-gray-600 border-gray-200 shadow-sm'
                            }`}
                          >
                            {s.attendanceStatus.replace(/_/g, ' ')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function MiniStat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className="p-3 bg-gray-50 rounded-xl">
      <p className="text-xs font-medium text-gray-500 uppercase">{label}</p>
      <p
        className={`text-lg font-bold mt-0.5 ${highlight ? 'text-emerald-600' : 'text-gray-900'}`}
      >
        {value}
      </p>
    </div>
  );
}

const RATING_COLOR: Record<string, string> = {
  achieved: 'bg-emerald-500',
  progressing: 'bg-teal-400',
  maintaining: 'bg-amber-400',
  regression: 'bg-red-400',
  not_rated: 'bg-gray-200',
};

export function OutcomesTab({
  data,
  isLoading,
  isError,
  onRetry,
}: {
  data: PatientOutcomeDetail | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  if (isLoading) return <RowsSkeleton rows={3} />;
  if (isError || !data) {
    return (
      <div className="text-center py-10">
        <p className="text-sm text-gray-500">Couldn’t load outcomes.</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 text-sm font-medium text-teal-600 hover:text-teal-700"
        >
          Try again
        </button>
      </div>
    );
  }
  const g = data.goalBreakdown;
  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          Session Summary
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <MiniStat label="Sessions" value={data.sessionCount} />
          <MiniStat
            label="Last session"
            value={
              data.lastSessionDate ? formatDateUS(data.lastSessionDate) : '—'
            }
          />
          <MiniStat
            label="Goals achieved"
            value={g.achieved}
            highlight={g.achieved > 0}
          />
          <MiniStat
            label="Screening change"
            value={
              data.screeningDelta === null
                ? '—'
                : `${data.screeningDelta > 0 ? '+' : ''}${data.screeningDelta}`
            }
            highlight={(data.screeningDelta ?? 0) > 0}
          />
        </div>
        {data.lastSessionNoteExcerpt && (
          <div className="mt-3 p-3 bg-gray-50 rounded-xl">
            <p className="text-xs font-medium text-gray-500 uppercase mb-1">
              Latest Note
              {data.lastTherapistName ? ` · ${data.lastTherapistName}` : ''}
            </p>
            <p className="text-sm text-gray-700">
              {data.lastSessionNoteExcerpt}
            </p>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-gray-900">
            Goal Progress Timeline
          </h3>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 print:hidden"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print
          </button>
        </div>
        {data.goalTimeline.length === 0 ? (
          <TabEmptyState
            icon={Target}
            title="No goals rated yet"
            description="Session-by-session goal ratings appear here once the therapist records them."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-2 pr-4"
                  >
                    Goal
                  </th>
                  {data.sessionDates.map((s) => (
                    <th
                      key={s.id}
                      scope="col"
                      className="text-xs font-medium text-gray-500 pb-2 px-1 whitespace-nowrap"
                    >
                      {new Date(s.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.goalTimeline.map((goal) => (
                  <tr key={goal.goalId} className="border-t border-gray-50">
                    <td className="py-2 pr-4">
                      <p className="text-sm text-gray-900">{goal.goalTitle}</p>
                      <p className="text-xs text-gray-500">
                        {domainLabel(goal.domain)} · {goal.currentProgress}%
                      </p>
                    </td>
                    {data.sessionDates.map((s) => {
                      const r = goal.ratings.find((x) => x.sessionId === s.id);
                      const key = (r?.rating ?? 'not_rated').toLowerCase();
                      return (
                        <td key={s.id} className="py-2 px-1 text-center">
                          <span
                            className={`inline-block w-7 h-7 rounded-lg mx-auto ${RATING_COLOR[key] ?? RATING_COLOR.not_rated}`}
                            title={r?.rating ?? 'Not rated'}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
              {Object.entries(RATING_COLOR).map(([k, cls]) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <span className={`w-3.5 h-3.5 rounded ${cls}`} />
                  {k.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <section>
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          Screening Scores Over Time
        </h3>
        {data.screeningScores.length === 0 ? (
          <TabEmptyState
            icon={Brain}
            title="No screening scores"
            description="Completed screenings will be plotted here by domain."
          />
        ) : data.screeningScores.length === 1 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Object.entries(data.screeningScores[0].domains ?? {}).map(
              ([d, v]) => (
                <div key={d} className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">{domainLabel(d)}</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {Math.round(v)}%
                  </p>
                </div>
              ),
            )}
          </div>
        ) : (
          <ScreeningChart scores={data.screeningScores} />
        )}
      </section>

      <section>
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          Milestones Achieved
        </h3>
        {data.milestones.length === 0 ? (
          <TabEmptyState
            icon={Award}
            title="No milestones yet"
            description="Milestones the therapist marks as achieved appear on this timeline."
          />
        ) : (
          <div className="relative pl-12">
            <div
              className="absolute left-4 top-0 bottom-0 w-px bg-gray-200"
              aria-hidden="true"
            />
            <ul className="space-y-4">
              {data.milestones.map((m) => (
                <li key={m.id} className="relative">
                  <span
                    className="absolute -left-12 w-8 h-8 rounded-full flex items-center justify-center"
                    style={{
                      background: `${domainColor(m.domain)}20`,
                      color: domainColor(m.domain),
                    }}
                    aria-hidden="true"
                  >
                    <Award className="w-4 h-4" />
                  </span>
                  <p className="text-sm text-gray-900">{m.description}</p>
                  <p className="text-xs text-gray-500">
                    {domainLabel(m.domain)}
                    {m.achievedAt ? ` · ${formatDateUS(m.achievedAt)}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
