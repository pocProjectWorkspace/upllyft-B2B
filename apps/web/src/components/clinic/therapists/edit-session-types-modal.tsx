'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { SessionType } from '@upllyft-b2b/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@upllyft-b2b/ui';
import { CheckCircle2, Loader2, Plus, Tag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ErrorState } from '@/components/error-state';
import { LinesSkeleton } from '@/components/skeletons';
import {
  useSaveSessionTypes,
  useTherapistSessionTypes,
  type SessionTypeDraft,
} from '@/hooks/use-clinic-therapists';
import { validateSessionTypeDrafts } from '@/lib/validation/clinic-therapists';

const CURRENCIES = ['INR', 'AED', 'USD'];

function emptyDraft(currency: string): SessionTypeDraft {
  return {
    name: '',
    description: '',
    duration: 45,
    defaultPrice: 0,
    overridePrice: '',
    currency,
  };
}

/**
 * Session types and pricing editor, ported from the platform's
 * `edit-session-types-modal.tsx`. Saves as a diff (delete / update / create /
 * pricing) in `useSaveSessionTypes`.
 */
export function EditSessionTypesModal({
  facilityId,
  therapistUserId,
  defaultCurrency,
  open,
  onOpenChange,
}: {
  facilityId: string;
  therapistUserId: string;
  /** The clinic's regional currency for new session types. */
  defaultCurrency: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center">
              <Tag className="w-4 h-4 text-teal-600" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle>Edit Session Types</DialogTitle>
              <DialogDescription>
                What this therapist offers, how long it takes and what it costs.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {open && (
          <Loader
            facilityId={facilityId}
            therapistUserId={therapistUserId}
            defaultCurrency={defaultCurrency}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Loader({
  facilityId,
  therapistUserId,
  defaultCurrency,
  onClose,
}: {
  facilityId: string;
  therapistUserId: string;
  defaultCurrency: string;
  onClose: () => void;
}) {
  const types = useTherapistSessionTypes(facilityId, therapistUserId);
  if (types.isPending) return <LinesSkeleton rows={3} />;
  if (types.isError) {
    return (
      <ErrorState
        variant="inline"
        description="Couldn’t load this therapist’s session types."
        error={types.error}
        onRetry={() => types.refetch()}
      />
    );
  }
  // Keyed on the loaded data so the drafts seed once per fetch, not in an effect.
  return (
    <DraftsForm
      key={types.dataUpdatedAt}
      facilityId={facilityId}
      therapistUserId={therapistUserId}
      original={types.data}
      defaultCurrency={defaultCurrency}
      onClose={onClose}
    />
  );
}

function DraftsForm({
  facilityId,
  therapistUserId,
  original,
  defaultCurrency,
  onClose,
}: {
  facilityId: string;
  therapistUserId: string;
  original: SessionType[];
  defaultCurrency: string;
  onClose: () => void;
}) {
  const save = useSaveSessionTypes(facilityId, therapistUserId);
  const [drafts, setDrafts] = useState<SessionTypeDraft[]>(() =>
    original.length === 0
      ? [emptyDraft(defaultCurrency)]
      : original.map((t) => ({
          id: t.id,
          name: t.name,
          description: t.description ?? '',
          duration: t.duration,
          defaultPrice: t.defaultPrice,
          overridePrice: t.sessionPricing?.[0]
            ? String(t.sessionPricing[0].price)
            : '',
          currency: t.currency,
        })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const update = (i: number, patch: Partial<SessionTypeDraft>) =>
    setDrafts((prev) =>
      prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)),
    );

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const problem = validateSessionTypeDrafts(drafts);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    save.mutate(
      { drafts, original },
      {
        onSuccess: () => {
          setSaved(true);
          setTimeout(onClose, 1500);
        },
        onError: (err) =>
          setError(getApiErrorMessage(err, 'Failed to save session types')),
      },
    );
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
          Session Types Saved!
        </h3>
        <p className="text-sm text-gray-500 max-w-sm">
          The therapist’s session types and pricing have been successfully
          updated.
        </p>
      </div>
    );
  }

  const input =
    'w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-teal-500';
  const label = 'block text-xs font-medium text-gray-600 mb-1';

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
        {drafts.map((d, i) => (
          <div
            key={d.id ?? `new-${i}`}
            className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                {d.id ? 'Existing' : 'New'} Session Type
              </span>
              <button
                type="button"
                onClick={() =>
                  setDrafts((prev) => prev.filter((_, idx) => idx !== i))
                }
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                aria-label={`Remove session type ${i + 1}`}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label htmlFor={`st-name-${i}`} className={label}>
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  id={`st-name-${i}`}
                  type="text"
                  value={d.name}
                  onChange={(ev) => update(i, { name: ev.target.value })}
                  placeholder="e.g. Speech Therapy, OT Session"
                  className={input}
                />
              </div>
              <div className="col-span-2">
                <label htmlFor={`st-desc-${i}`} className={label}>
                  Description
                </label>
                <input
                  id={`st-desc-${i}`}
                  type="text"
                  value={d.description}
                  onChange={(ev) => update(i, { description: ev.target.value })}
                  placeholder="Brief description (optional)"
                  className={input}
                />
              </div>
              <div>
                <label htmlFor={`st-dur-${i}`} className={label}>
                  Duration (mins) <span className="text-red-500">*</span>
                </label>
                <input
                  id={`st-dur-${i}`}
                  type="number"
                  min={1}
                  value={d.duration}
                  onChange={(ev) =>
                    update(i, { duration: parseInt(ev.target.value, 10) || 0 })
                  }
                  className={input}
                />
              </div>
              <div>
                <label htmlFor={`st-price-${i}`} className={label}>
                  Default Price <span className="text-red-500">*</span>
                </label>
                <input
                  id={`st-price-${i}`}
                  type="number"
                  min={0}
                  step="0.01"
                  value={d.defaultPrice}
                  onChange={(ev) =>
                    update(i, {
                      defaultPrice: parseFloat(ev.target.value) || 0,
                    })
                  }
                  className={input}
                />
              </div>
              <div>
                <label htmlFor={`st-override-${i}`} className={label}>
                  Override Price
                </label>
                <input
                  id={`st-override-${i}`}
                  type="number"
                  min={0}
                  step="0.01"
                  value={d.overridePrice}
                  onChange={(ev) =>
                    update(i, { overridePrice: ev.target.value })
                  }
                  placeholder="Optional"
                  className={input}
                />
              </div>
              <div>
                <label htmlFor={`st-cur-${i}`} className={label}>
                  Currency
                </label>
                <select
                  id={`st-cur-${i}`}
                  value={d.currency}
                  onChange={(ev) => update(i, { currency: ev.target.value })}
                  className={input}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() =>
          setDrafts((prev) => [...prev, emptyDraft(defaultCurrency)])
        }
        className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50 transition-colors"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        Add Session Type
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
            'Save Session Types'
          )}
        </Button>
      </div>
    </form>
  );
}
