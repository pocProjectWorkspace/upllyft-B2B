'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { AvailabilitySlot } from '@upllyft-b2b/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@upllyft-b2b/ui';
import { CheckCircle2, Clock, Loader2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useUpdateTherapistSchedule } from '@/hooks/use-clinic-therapists';
import { validateSlots } from '@/lib/validation/clinic-therapists';

export const DAY_OPTIONS = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];
const DEFAULT_SLOT: AvailabilitySlot = {
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '17:00',
};

/**
 * Weekly availability editor, ported from the platform's `edit-schedule-modal.tsx`.
 * The API replaces the whole set on save. Takes the therapist's **User id**, which
 * is what `/admin/clinic/therapists/:id/schedule` resolves (the platform page passed
 * the profile id and 404'd).
 */
export function EditScheduleModal({
  facilityId,
  therapistId,
  therapistUserId,
  initialAvailability,
  open,
  onOpenChange,
}: {
  facilityId: string;
  therapistId: string;
  therapistUserId: string;
  initialAvailability: AvailabilitySlot[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center">
              <Clock className="w-4 h-4 text-teal-600" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle>Edit Availability Schedule</DialogTitle>
              <DialogDescription>
                Hours the therapist can be booked, per weekday.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <SlotEditor
          facilityId={facilityId}
          therapistId={therapistId}
          therapistUserId={therapistUserId}
          initial={initialAvailability}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function SlotEditor({
  facilityId,
  therapistId,
  therapistUserId,
  initial,
  onClose,
}: {
  facilityId: string;
  therapistId: string;
  therapistUserId: string;
  initial: AvailabilitySlot[];
  onClose: () => void;
}) {
  const save = useUpdateTherapistSchedule(
    facilityId,
    therapistUserId,
    therapistId,
  );
  const [slots, setSlots] = useState<AvailabilitySlot[]>(() =>
    initial.length > 0 ? initial.map((s) => ({ ...s })) : [{ ...DEFAULT_SLOT }],
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const update = (i: number, patch: Partial<AvailabilitySlot>) =>
    setSlots((prev) =>
      prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    );

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const problem = validateSlots(slots);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    save.mutate(slots, {
      onSuccess: () => {
        setSaved(true);
        setTimeout(onClose, 1500);
      },
      onError: (err) =>
        setError(getApiErrorMessage(err, 'Failed to update schedule')),
    });
  };

  if (saved) {
    return (
      <div
        className="py-12 flex flex-col items-center justify-center text-center"
        role="status"
      >
        <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-green-500" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Schedule Updated!
        </h3>
        <p className="text-sm text-gray-500 max-w-sm">
          The therapist’s availability schedule has been successfully saved.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl"
        >
          {error}
        </div>
      )}

      <div className="space-y-3">
        {slots.map((slot, i) => (
          <div
            key={i}
            className="flex flex-wrap sm:flex-nowrap gap-2 items-center p-3 bg-gray-50 rounded-xl border border-gray-200"
          >
            <select
              value={slot.dayOfWeek}
              onChange={(ev) =>
                update(i, { dayOfWeek: Number(ev.target.value) })
              }
              aria-label={`Day for slot ${i + 1}`}
              className="flex-1 min-w-[8rem] px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-teal-500"
            >
              {DAY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <input
              type="time"
              value={slot.startTime}
              onChange={(ev) => update(i, { startTime: ev.target.value })}
              aria-label={`Start time for slot ${i + 1}`}
              className="w-32 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-teal-500"
            />
            <span className="text-gray-400">-</span>
            <input
              type="time"
              value={slot.endTime}
              onChange={(ev) => update(i, { endTime: ev.target.value })}
              aria-label={`End time for slot ${i + 1}`}
              className="w-32 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-teal-500"
            />
            <button
              type="button"
              onClick={() =>
                setSlots((prev) => prev.filter((_, idx) => idx !== i))
              }
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors ml-1"
              aria-label={`Remove slot ${i + 1}`}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setSlots((prev) => [...prev, { ...DEFAULT_SLOT }])}
        className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50 transition-colors"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        Add Availability Slot
      </button>

      <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={save.isPending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={save.isPending}
          className="bg-teal-600 hover:bg-teal-700 bg-none"
        >
          {save.isPending ? (
            <>
              <Loader2
                className="w-4 h-4 animate-spin mr-2"
                aria-hidden="true"
              />
              Saving...
            </>
          ) : (
            'Save Schedule'
          )}
        </Button>
      </div>
    </form>
  );
}
