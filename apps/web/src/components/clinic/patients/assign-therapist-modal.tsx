'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { TherapistOption } from '@upllyft-b2b/types';
import {
  Avatar,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  useToast,
} from '@upllyft-b2b/ui';
import { AlertCircle, Check, Loader2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ErrorState } from '@/components/error-state';
import { LinesSkeleton } from '@/components/skeletons';
import {
  useAssignTherapist,
  useTherapistOptions,
} from '@/hooks/use-clinic-patients';

/**
 * Assign a therapist, ported from the platform's `assign-therapist-modal.tsx`.
 * Creates the case (CM-YYYYMMDD-XXXX) on first assignment and sets the child
 * ACTIVE; adds the therapist to the open case otherwise.
 */
export function AssignTherapistModal({
  facilityId,
  childId,
  childName,
  open,
  onOpenChange,
  onAssigned,
}: {
  facilityId: string;
  childId: string;
  childName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssigned?: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-5 border-b border-gray-100">
          <DialogTitle>Assign Therapist</DialogTitle>
          <DialogDescription>for {childName}</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so search/selection reset on every opening. */}
        <AssignBody
          facilityId={facilityId}
          childId={childId}
          childName={childName}
          onClose={() => onOpenChange(false)}
          onAssigned={onAssigned}
        />
      </DialogContent>
    </Dialog>
  );
}

function AssignBody({
  facilityId,
  childId,
  childName,
  onClose,
  onAssigned,
}: {
  facilityId: string;
  childId: string;
  childName: string;
  onClose: () => void;
  onAssigned?: () => void;
}) {
  const { toast } = useToast();
  const therapists = useTherapistOptions(facilityId, true);
  const assign = useAssignTherapist(facilityId);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (therapists.data ?? []).filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.specializations.some((s) => s.toLowerCase().includes(q)),
    );
  }, [therapists.data, search]);

  const handleAssign = () => {
    if (!selectedId) return;
    setError(null);
    const chosen = therapists.data?.find((t) => t.id === selectedId);
    assign.mutate(
      { childId, therapistId: selectedId },
      {
        onSuccess: (result) => {
          if (result.warning === 'therapist_already_assigned') {
            setError(
              `${chosen?.name ?? 'This therapist'} is already on ${childName}'s open case.`,
            );
            return;
          }
          toast({
            title:
              result.action === 'case_created'
                ? 'Case created'
                : 'Added to existing case',
            description:
              result.action === 'case_created'
                ? `${result.caseNumber ?? 'A case'} was opened for ${childName}.`
                : `${chosen?.name ?? 'The therapist'} joined ${childName}'s open case.`,
            variant: 'success',
          });
          onAssigned?.();
          onClose();
        },
        onError: (err) =>
          setError(getApiErrorMessage(err, 'Could not assign the therapist')),
      },
    );
  };

  return (
    <>
      <div className="p-4 border-b border-gray-100">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or specialisation…"
            aria-label="Search therapists"
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          />
        </div>
      </div>

      <div
        className="flex-1 overflow-y-auto p-2"
        role="listbox"
        aria-label="Therapists"
      >
        {therapists.isPending ? (
          <div className="p-2">
            <LinesSkeleton rows={4} />
          </div>
        ) : therapists.isError ? (
          <ErrorState
            variant="inline"
            description="Couldn’t load this clinic’s therapists."
            error={therapists.error}
            onRetry={() => therapists.refetch()}
          />
        ) : filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-gray-500">
            {therapists.data?.length
              ? 'No therapists match your search.'
              : 'No therapists at this clinic yet. Add them from the Staff tab.'}
          </p>
        ) : (
          filtered.map((t) => (
            <TherapistRow
              key={t.id}
              therapist={t}
              selected={selectedId === t.id}
              onSelect={setSelectedId}
            />
          ))
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-4 mb-2 flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700"
        >
          <AlertCircle
            className="w-4 h-4 mt-0.5 flex-shrink-0"
            aria-hidden="true"
          />
          {error}
        </div>
      )}

      <div className="p-4 border-t border-gray-100 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-xl"
          disabled={assign.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleAssign}
          disabled={!selectedId || assign.isPending}
          className="px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-xl hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {assign.isPending && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          Assign & Create Case
        </button>
      </div>
    </>
  );
}

function TherapistRow({
  therapist: t,
  selected,
  onSelect,
}: {
  therapist: TherapistOption;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const reason = t.assignable
    ? null
    : /expired/i.test(t.unassignableReason ?? '')
      ? 'Licence expired'
      : 'Licence not verified';
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      disabled={!t.assignable}
      title={t.unassignableReason ?? undefined}
      onClick={() => onSelect(t.id)}
      className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${
        selected ? 'bg-teal-50 ring-2 ring-teal-500' : 'hover:bg-gray-50'
      } ${!t.assignable ? 'opacity-60 cursor-not-allowed' : ''}`}
    >
      <Avatar name={t.name} src={t.avatar ?? undefined} size="md" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{t.name}</p>
        <p className="text-xs text-gray-500 truncate">
          {t.specializations.length ? t.specializations.join(', ') : t.email}
        </p>
        {reason && <p className="text-xs text-amber-700 mt-0.5">{reason}</p>}
      </div>
      {selected && (
        <Check className="w-4 h-4 text-teal-600" aria-hidden="true" />
      )}
    </button>
  );
}
