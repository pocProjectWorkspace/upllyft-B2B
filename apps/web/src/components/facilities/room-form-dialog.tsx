'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { Room } from '@upllyft-b2b/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  useToast,
} from '@upllyft-b2b/ui';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Field } from '@/components/field';
import { useRoomMutations } from '@/hooks/use-facilities';
import {
  compact,
  roomSchema,
  type RoomValues,
} from '@/lib/validation/facility';

export function RoomFormDialog({
  facilityId,
  room,
  open,
  onOpenChange,
}: {
  facilityId: string;
  /** Present when editing. */
  room?: Room | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const { create, update } = useRoomMutations(facilityId);
  const busy = create.isPending || update.isPending;
  const form = useForm<RoomValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      name: room?.name ?? '',
      ageBandLabel: room?.ageBandLabel ?? '',
    },
  });
  const { register, handleSubmit, formState, reset } = form;

  useEffect(() => {
    if (open)
      reset({ name: room?.name ?? '', ageBandLabel: room?.ageBandLabel ?? '' });
  }, [open, room, reset]);

  const onSubmit = handleSubmit((values) => {
    const done = () => {
      toast({
        title: room ? 'Room updated' : 'Room added',
        variant: 'success',
      });
      onOpenChange(false);
    };
    const fail = (err: unknown) =>
      toast({
        title: getApiErrorMessage(err, 'Could not save the room'),
        variant: 'destructive',
      });
    const payload = compact(values) as { name: string; ageBandLabel?: string };
    if (room)
      update.mutate(
        { roomId: room.id, ...payload },
        { onSuccess: done, onError: fail },
      );
    else create.mutate(payload, { onSuccess: done, onError: fail });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{room ? 'Edit room' : 'Add a room'}</DialogTitle>
          <DialogDescription>
            Rooms are the groups children belong to, such as “Butterflies” or
            “Year 1”.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field
            id="room-name"
            label="Name"
            required
            error={formState.errors.name?.message}
          >
            <Input
              id="room-name"
              placeholder="Butterflies"
              {...register('name')}
            />
          </Field>
          <Field
            id="room-age"
            label="Age band"
            hint="Free text, for display only."
            error={formState.errors.ageBandLabel?.message}
          >
            <Input
              id="room-age"
              placeholder="2–3 years"
              {...register('ageBandLabel')}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : room ? 'Save changes' : 'Add room'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
