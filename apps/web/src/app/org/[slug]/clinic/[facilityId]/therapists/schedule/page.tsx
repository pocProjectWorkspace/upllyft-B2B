'use client';

import { APP_URLS } from '@upllyft-b2b/api-client';
import type {
  ScheduleAppointment,
  ScheduleTherapist,
} from '@upllyft-b2b/types';
import { Avatar, Skeleton } from '@upllyft-b2b/ui';
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns3,
  LayoutGrid,
  List,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ErrorState } from '@/components/error-state';
import { useConsolidatedSchedule } from '@/hooks/use-clinic-therapists';
import {
  bookingStatusColor,
  bookingStatusLabel,
  formatTime12,
  getWeekDates,
  sameDay,
  toDateInput,
} from '@/lib/clinic-format';

/** Eight colours so neighbouring therapists never share one (platform `THERAPIST_COLORS`). */
const THERAPIST_COLORS = [
  {
    bg: 'bg-teal-50',
    border: 'border-teal-300',
    text: 'text-teal-700',
    dot: 'bg-teal-500',
  },
  {
    bg: 'bg-blue-50',
    border: 'border-blue-300',
    text: 'text-blue-700',
    dot: 'bg-blue-500',
  },
  {
    bg: 'bg-purple-50',
    border: 'border-purple-300',
    text: 'text-purple-700',
    dot: 'bg-purple-500',
  },
  {
    bg: 'bg-amber-50',
    border: 'border-amber-300',
    text: 'text-amber-700',
    dot: 'bg-amber-500',
  },
  {
    bg: 'bg-rose-50',
    border: 'border-rose-300',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
  },
  {
    bg: 'bg-indigo-50',
    border: 'border-indigo-300',
    text: 'text-indigo-700',
    dot: 'bg-indigo-500',
  },
  {
    bg: 'bg-emerald-50',
    border: 'border-emerald-300',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
  },
  {
    bg: 'bg-orange-50',
    border: 'border-orange-300',
    text: 'text-orange-700',
    dot: 'bg-orange-500',
  },
];
type Color = (typeof THERAPIST_COLORS)[number];

/** 30-minute rows from 08:00 to 18:30. */
const HALF_HOUR_SLOTS = Array.from({ length: 22 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});

type ViewMode = 'day' | 'week' | 'list';
const VIEWS: { key: ViewMode; label: string; icon: LucideIcon }[] = [
  { key: 'day', label: 'Day', icon: Columns3 },
  { key: 'week', label: 'Week', icon: LayoutGrid },
  { key: 'list', label: 'List', icon: List },
];

const bookingHref = (id: string) => `${APP_URLS.main}/booking/bookings/${id}`;

function slotDate(slot: string, date: Date): Date {
  const [h, m] = slot.split(':').map(Number);
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  return d;
}
function formatSlot(slot: string): string {
  const [h, m] = slot.split(':').map(Number);
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
/** The appointment that starts in this slot, or the one spanning it (rendered empty). */
function slotState(
  appointments: ScheduleAppointment[],
  slot: string,
  date: Date,
) {
  const at = slotDate(slot, date).getTime();
  let starts: ScheduleAppointment | null = null;
  let spanning: ScheduleAppointment | null = null;
  for (const a of appointments) {
    const start = new Date(a.startDateTime);
    if (!sameDay(start, date)) continue;
    const s = start.getTime();
    const e = new Date(a.endDateTime).getTime();
    if (s === at) starts = a;
    else if (at > s && at < e) spanning = a;
  }
  return { starts, spanning };
}

/**
 * Consolidated schedule, ported from the platform's `/clinic/therapists/schedule`:
 * Day (therapists across, half-hours down), Week (mini calendar per therapist), List.
 */
export default function SchedulePage() {
  const { slug, facilityId } = useParams<{
    slug: string;
    facilityId: string;
  }>();
  const base = `/org/${slug}/clinic/${facilityId}/therapists`;
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('day');

  const dateString = toDateInput(currentDate);
  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate]);
  const params = useMemo(
    () =>
      viewMode === 'week'
        ? {
            startDate: toDateInput(weekDates[0]),
            endDate: toDateInput(weekDates[6]),
          }
        : { date: dateString },
    [viewMode, weekDates, dateString],
  );
  const schedule = useConsolidatedSchedule(facilityId, params);
  const therapists = useMemo(
    () => schedule.data?.therapists ?? [],
    [schedule.data],
  );

  const colorMap = useMemo(() => {
    const map = new Map<string, Color>();
    therapists.forEach((t, i) =>
      map.set(t.id, THERAPIST_COLORS[i % THERAPIST_COLORS.length]),
    );
    return map;
  }, [therapists]);
  const colorOf = (id: string) => colorMap.get(id) ?? THERAPIST_COLORS[0];
  const totalAppointments = therapists.reduce(
    (sum, t) => sum + t.appointments.length,
    0,
  );
  const allAppointments = useMemo(
    () =>
      therapists
        .flatMap((t) => t.appointments.map((a) => ({ ...a, therapist: t })))
        .sort(
          (a, b) =>
            new Date(a.startDateTime).getTime() -
            new Date(b.startDateTime).getTime(),
        ),
    [therapists],
  );

  const shift = (days: number) =>
    setCurrentDate(
      (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days),
    );
  const isToday = sameDay(currentDate, new Date());

  return (
    <div className="max-w-[1400px] mx-auto space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={base}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            aria-label="Back to therapists"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Schedule</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {totalAppointments} appointment
              {totalAppointments !== 1 ? 's' : ''}
              {' · '}
              {therapists.length} therapist{therapists.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <div
          className="flex items-center bg-gray-100 rounded-xl p-0.5"
          role="tablist"
          aria-label="View"
        >
          {VIEWS.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={viewMode === v.key}
              onClick={() => setViewMode(v.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                viewMode === v.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <v.icon className="w-4 h-4" aria-hidden="true" />
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Date Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-gray-100 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shift(viewMode === 'week' ? -7 : -1)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            aria-label="Previous"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => shift(viewMode === 'week' ? 7 : 1)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            aria-label="Next"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="text-sm font-semibold text-gray-900 ml-2">
            {viewMode === 'week'
              ? `${weekDates[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekDates[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
              : currentDate.toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
          </span>
          {!isToday && (
            <button
              type="button"
              onClick={() => setCurrentDate(new Date())}
              className="ml-2 px-2.5 py-1 text-xs font-medium text-teal-600 bg-teal-50 rounded-lg hover:bg-teal-100 transition-colors"
            >
              Today
            </button>
          )}
        </div>
        <input
          type="date"
          value={dateString}
          onChange={(e) =>
            e.target.value &&
            setCurrentDate(new Date(`${e.target.value}T12:00:00`))
          }
          aria-label="Pick a date"
          className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
        />
      </div>

      {schedule.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : schedule.isError ? (
        <div className="bg-white rounded-2xl border border-gray-100">
          <ErrorState
            variant="inline"
            description="Couldn’t load the schedule."
            error={schedule.error}
            onRetry={() => schedule.refetch()}
          />
        </div>
      ) : viewMode === 'day' ? (
        therapists.length === 0 ? (
          <Empty message="No therapists to display" />
        ) : (
          <DayGrid
            therapists={therapists}
            date={currentDate}
            colorOf={colorOf}
            base={base}
          />
        )
      ) : viewMode === 'week' ? (
        therapists.length === 0 ? (
          <Empty message="No therapists to display" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {therapists.map((t) => (
              <WeekCard
                key={t.id}
                therapist={t}
                weekDates={weekDates}
                color={colorOf(t.id)}
                base={base}
              />
            ))}
          </div>
        )
      ) : allAppointments.length === 0 ? (
        <Empty message="No appointments scheduled" />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden divide-y divide-gray-50">
          {allAppointments.map((a) => {
            const color = colorOf(a.therapist.id);
            return (
              <a
                key={a.id}
                href={bookingHref(a.id)}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50/50 transition-colors"
              >
                <div className="w-20 flex-shrink-0 text-center">
                  <p className="text-sm font-medium text-gray-900">
                    {formatTime12(a.startDateTime)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatTime12(a.endDateTime)}
                  </p>
                </div>
                <span
                  className={`w-2 h-8 rounded-full flex-shrink-0 ${color.dot}`}
                  aria-hidden="true"
                />
                <div className="flex items-center gap-2 w-40 flex-shrink-0">
                  <Avatar
                    name={a.therapist.name}
                    src={a.therapist.avatar || undefined}
                    size="sm"
                  />
                  <span className="text-sm text-gray-700 truncate">
                    {a.therapist.name}
                  </span>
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
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg border ${bookingStatusColor(a.status)}`}
                >
                  {bookingStatusLabel(a.status)}
                </span>
              </a>
            );
          })}
        </div>
      )}

      {therapists.length > 0 && viewMode === 'day' && !schedule.isPending && (
        <div className="flex flex-wrap items-center gap-3 px-1">
          <span className="text-xs text-gray-500">Therapists:</span>
          {therapists.map((t) => (
            <span
              key={t.id}
              className="flex items-center gap-1.5 text-xs text-gray-600"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${colorOf(t.id).dot}`}
                aria-hidden="true"
              />
              {t.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function DayGrid({
  therapists,
  date,
  colorOf,
  base,
}: {
  therapists: ScheduleTherapist[];
  date: Date;
  colorOf: (id: string) => Color;
  base: string;
}) {
  const columns = {
    gridTemplateColumns: `80px repeat(${therapists.length}, 1fr)`,
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          <div
            className="grid border-b border-gray-100 sticky top-0 bg-white z-10"
            style={columns}
          >
            <div className="px-3 py-3 text-xs font-medium text-gray-500 uppercase border-r border-gray-100">
              Time
            </div>
            {therapists.map((t) => (
              <div
                key={t.id}
                className="px-3 py-3 text-center border-r border-gray-100 last:border-r-0"
              >
                <Link
                  href={`${base}/${t.id}`}
                  className="inline-flex flex-col items-center gap-1 group"
                >
                  <div className="relative">
                    <Avatar
                      name={t.name}
                      src={t.avatar || undefined}
                      size="sm"
                    />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${colorOf(t.id).dot}`}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-xs font-medium text-gray-900 group-hover:text-teal-700 truncate max-w-[100px]">
                    {t.name}
                  </span>
                </Link>
              </div>
            ))}
          </div>

          {HALF_HOUR_SLOTS.map((slot) => (
            <div
              key={slot}
              className="grid border-b border-gray-50 min-h-[48px]"
              style={columns}
            >
              <div className="px-3 py-1.5 text-xs text-gray-400 border-r border-gray-100 flex items-start pt-2">
                {formatSlot(slot)}
              </div>
              {therapists.map((t) => {
                const color = colorOf(t.id);
                const { starts, spanning } = slotState(
                  t.appointments,
                  slot,
                  date,
                );
                if (!starts && spanning) {
                  return (
                    <div
                      key={t.id}
                      className={`border-r border-gray-50 last:border-r-0 ${color.bg} border-l-2 ${color.border}`}
                    />
                  );
                }
                if (starts) {
                  const minutes =
                    (new Date(starts.endDateTime).getTime() -
                      new Date(starts.startDateTime).getTime()) /
                    60000;
                  const span = Math.max(1, Math.round(minutes / 30));
                  return (
                    <a
                      key={t.id}
                      href={bookingHref(starts.id)}
                      className={`block border-r border-gray-50 last:border-r-0 ${color.bg} border-l-2 ${color.border} px-2 py-1.5 hover:opacity-80 transition-opacity`}
                      style={span > 1 ? { gridRow: `span ${span}` } : undefined}
                    >
                      <p
                        className={`text-xs font-medium ${color.text} truncate`}
                      >
                        {starts.patient?.name || 'Patient'}
                      </p>
                      <p className="text-[10px] text-gray-500 truncate">
                        {starts.sessionType || 'Session'}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {formatTime12(starts.startDateTime)} -{' '}
                        {formatTime12(starts.endDateTime)}
                      </p>
                    </a>
                  );
                }
                return (
                  <div
                    key={t.id}
                    className="border-r border-gray-50 last:border-r-0"
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WeekCard({
  therapist: t,
  weekDates,
  color,
  base,
}: {
  therapist: ScheduleTherapist;
  weekDates: Date[];
  color: Color;
  base: string;
}) {
  const today = new Date();
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-gray-100">
        <div className="relative">
          <Avatar name={t.name} src={t.avatar || undefined} size="sm" />
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${color.dot}`}
            aria-hidden="true"
          />
        </div>
        <div className="min-w-0">
          <Link
            href={`${base}/${t.id}`}
            className="text-sm font-medium text-gray-900 hover:text-teal-700 truncate block"
          >
            {t.name}
          </Link>
          <p className="text-xs text-gray-500">
            {t.appointments.length} appointment
            {t.appointments.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-7">
        {weekDates.map((date, i) => {
          const dayAppts = t.appointments.filter((a) =>
            sameDay(new Date(a.startDateTime), date),
          );
          const isToday = sameDay(date, today);
          return (
            <div
              key={i}
              className={`p-2 text-center border-r border-b border-gray-50 last:border-r-0 ${isToday ? 'bg-teal-50/50' : ''}`}
            >
              <p className="text-[10px] font-medium text-gray-400">
                {'SMTWTFS'[i]}
              </p>
              <p
                className={`text-xs font-medium ${isToday ? 'text-teal-600' : 'text-gray-700'}`}
              >
                {date.getDate()}
              </p>
              {dayAppts.length > 0 && (
                <div className="mt-1 flex justify-center gap-0.5">
                  {dayAppts.slice(0, 3).map((a) => (
                    <span
                      key={a.id}
                      className={`w-1.5 h-1.5 rounded-full ${color.dot}`}
                      aria-hidden="true"
                    />
                  ))}
                  {dayAppts.length > 3 && (
                    <span className="text-[8px] text-gray-400">
                      +{dayAppts.length - 3}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {t.appointments.length > 0 && (
        <div className="max-h-40 overflow-y-auto divide-y divide-gray-50">
          {t.appointments.slice(0, 5).map((a) => (
            <a
              key={a.id}
              href={bookingHref(a.id)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 transition-colors"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${color.dot}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-gray-900 truncate">
                  {a.patient?.name || 'Patient'}
                </p>
                <p className="text-[10px] text-gray-500">
                  {formatTime12(a.startDateTime)}
                </p>
              </div>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-medium rounded border ${bookingStatusColor(a.status)}`}
              >
                {bookingStatusLabel(a.status)}
              </span>
            </a>
          ))}
          {t.appointments.length > 5 && (
            <p className="px-3 py-2 text-xs text-gray-400 text-center">
              +{t.appointments.length - 5} more
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <CalendarDays className="w-8 h-8 text-gray-400" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{message}</h3>
      <p className="text-sm text-gray-500 max-w-md mx-auto">
        No appointments are scheduled for this time period. Check a different
        date or view.
      </p>
    </div>
  );
}
