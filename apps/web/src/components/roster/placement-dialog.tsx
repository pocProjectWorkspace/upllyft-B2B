'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
  useToast,
} from '@upllyft-b2b/ui';
import { useState } from 'react';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import type { RosterRow } from '@/components/roster/roster-table';
import {
  useFacilityMembers,
  useRooms,
  useRosterMutations,
} from '@/hooks/use-facilities';

/**
 * Move a child to another room and/or change their keyworker. Rooms and staff are
 * loaded for the child's facility when the dialog opens; "None" clears the field
 * (the API accepts `null`).
 */
export function PlacementDialog({
  row,
  open,
  onOpenChange,
}: {
  row: RosterRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        // Keyed on the affiliation so the selects start from the row's current values.
        <PlacementBody
          key={row.affiliationId ?? row.childId}
          row={row}
          onOpenChange={onOpenChange}
        />
      )}
    </Dialog>
  );
}

function PlacementBody({
  row,
  onOpenChange,
}: {
  row: RosterRow;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const rooms = useRooms(row.facilityId);
  const staff = useFacilityMembers(row.facilityId);
  const { place } = useRosterMutations(row.facilityId);
  const [roomId, setRoomId] = useState(row.room?.id ?? '');
  const [keyworkerId, setKeyworkerId] = useState(row.keyworker?.memberId ?? '');

  const loading = rooms.isPending || staff.isPending;
  const dirty =
    roomId !== (row.room?.id ?? '') ||
    keyworkerId !== (row.keyworker?.memberId ?? '');
  const activeStaff = (staff.data ?? []).filter((s) => s.status === 'ACTIVE');

  const save = () => {
    if (!row.affiliationId) return;
    place.mutate(
      {
        affiliationId: row.affiliationId,
        roomId: roomId || null,
        keyworkerId: keyworkerId || null,
      },
      {
        onSuccess: () => {
          toast({ title: 'Placement updated', variant: 'success' });
          onOpenChange(false);
        },
        onError: (err) =>
          toast({
            title: getApiErrorMessage(err, 'Could not update the placement'),
            variant: 'destructive',
          }),
      },
    );
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Room and keyworker for {row.firstName}</DialogTitle>
        <DialogDescription>
          Placement is presentation only: it changes nothing about what this
          site may see.
        </DialogDescription>
      </DialogHeader>

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-10 rounded-xl" />
        </div>
      ) : rooms.isError || staff.isError ? (
        <p className="text-sm text-red-600" role="alert">
          Couldn’t load this site’s rooms and staff. Close and try again.
        </p>
      ) : (
        <div className="space-y-4">
          <Field id="placement-room" label="Room">
            <NativeSelect
              id="placement-room"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
            >
              <option value="">Not placed</option>
              {(rooms.data ?? []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.ageBandLabel ? ` · ${r.ageBandLabel}` : ''}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field id="placement-keyworker" label="Keyworker">
            <NativeSelect
              id="placement-keyworker"
              value={keyworkerId}
              onChange={(e) => setKeyworkerId(e.target.value)}
            >
              <option value="">None</option>
              {activeStaff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.user.name ?? s.user.email}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="ghost"
          onClick={() => onOpenChange(false)}
          disabled={place.isPending}
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={save}
          disabled={loading || !dirty || place.isPending}
        >
          {place.isPending ? 'Saving…' : 'Save placement'}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
