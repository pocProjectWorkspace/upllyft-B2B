'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { RosterChild } from '@upllyft-b2b/types';
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  useToast,
} from '@upllyft-b2b/ui';
import { Baby, Lock, MoreHorizontal, Unlock } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PlacementDialog } from '@/components/roster/placement-dialog';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { AffiliationBadge } from '@/components/status-badge';
import { useRosterMutations } from '@/hooks/use-facilities';
import { formatAge } from '@/lib/format';

/** A roster row annotated with the facility it belongs to (for the cross-site children page). */
export type RosterRow = RosterChild & {
  facilityId: string;
  facilityName?: string;
};

export function RosterTable({
  rows,
  isLoading,
  isError,
  error,
  onRetry,
  showFacility,
  canManage,
  emptyAction,
  emptyTitle = 'No children on the roster yet',
  emptyDescription = 'Add a child to invite their guardian and start recording observations.',
}: {
  rows: RosterRow[] | undefined;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  showFacility?: boolean;
  canManage: boolean;
  emptyAction?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const columns: DataTableColumn<RosterRow>[] = [
    {
      key: 'child',
      header: 'Child',
      cell: (r) => (
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 ${
              r.consentGranted
                ? 'bg-teal-50 text-teal-700'
                : 'bg-gray-100 text-gray-500'
            }`}
            aria-hidden="true"
          >
            {r.firstName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">{r.firstName}</p>
            <p className="text-xs text-gray-500">
              {formatAge(r.dateOfBirth)}
              {r.gender ? ` · ${r.gender}` : ''}
            </p>
          </div>
        </div>
      ),
    },
    ...(showFacility
      ? [
          {
            key: 'facility',
            header: 'Site',
            cell: (r: RosterRow) => (
              <span className="text-gray-700">{r.facilityName ?? '—'}</span>
            ),
            className: 'hidden md:table-cell',
          },
        ]
      : []),
    {
      key: 'room',
      header: 'Room',
      cell: (r) => (
        <span className="text-gray-700">
          {r.room?.name ?? <span className="text-gray-400">Not placed</span>}
        </span>
      ),
      className: 'hidden sm:table-cell',
    },
    {
      key: 'keyworker',
      header: 'Keyworker',
      cell: (r) => (
        <span className="text-gray-700">
          {r.keyworker?.name ?? <span className="text-gray-400">—</span>}
        </span>
      ),
      className: 'hidden lg:table-cell',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (r) => <AffiliationBadge status={r.affiliationStatus} />,
    },
    {
      key: 'consent',
      header: 'Consent',
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          <Badge color={r.consentGranted ? 'green' : 'gray'}>
            {r.consentGranted ? (
              <Unlock className="w-3 h-3 mr-1" aria-hidden="true" />
            ) : (
              <Lock className="w-3 h-3 mr-1" aria-hidden="true" />
            )}
            {r.consentGranted ? 'Observe' : 'Locked'}
          </Badge>
          {r.consentGranted && (
            <Badge color={r.screeningConsentGranted ? 'green' : 'yellow'}>
              {r.screeningConsentGranted ? 'Screen' : 'No screening'}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'guardian',
      header: 'Guardian',
      cell: (r) =>
        r.guardian ? (
          <div className="min-w-0">
            <p className="text-gray-900 truncate">{r.guardian.name}</p>
            <p className="text-xs text-gray-500 truncate">
              {r.guardian.email}
              {r.guardian.onPlatform ? '' : ' · not on Upllyft yet'}
            </p>
          </div>
        ) : (
          <span className="text-gray-400">—</span>
        ),
      className: 'hidden md:table-cell',
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            cell: (r: RosterRow) => <RowActions row={r} />,
            className: 'w-12 text-right',
          },
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => `${r.facilityId}:${r.childId}`}
      isLoading={isLoading}
      isError={isError}
      error={error}
      onRetry={onRetry}
      caption="Children on the roster"
      empty={
        <EmptyState
          icon={Baby}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      }
    />
  );
}

function RowActions({ row }: { row: RosterRow }) {
  const { toast } = useToast();
  const { requestScreening, resendClaimLink, end } = useRosterMutations(
    row.facilityId,
  );
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [placing, setPlacing] = useState(false);
  const affiliationId = row.affiliationId;
  if (!affiliationId) return null;

  const fail = (title: string) => (err: unknown) =>
    toast({
      title,
      description: getApiErrorMessage(err),
      variant: 'destructive',
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Actions for ${row.firstName}`}
          >
            <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {!row.consentGranted && (
            <DropdownMenuItem
              onSelect={() =>
                resendClaimLink.mutate(affiliationId, {
                  onSuccess: () =>
                    toast({ title: 'Claim link re-sent', variant: 'success' }),
                  onError: fail('Could not re-send the link'),
                })
              }
            >
              Re-send guardian link
            </DropdownMenuItem>
          )}
          {row.consentGranted && !row.screeningConsentGranted && (
            <DropdownMenuItem
              onSelect={() =>
                requestScreening.mutate(affiliationId, {
                  onSuccess: () =>
                    toast({
                      title: 'Screening consent requested',
                      variant: 'success',
                    }),
                  onError: fail('Could not request consent'),
                })
              }
            >
              Request screening consent
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setPlacing(true)}>
            Change room or keyworker
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-red-600 focus:text-red-700"
            onSelect={() => setConfirmEnd(true)}
          >
            End enrolment
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PlacementDialog row={row} open={placing} onOpenChange={setPlacing} />
      <ConfirmDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        title={`End ${row.firstName}’s enrolment?`}
        description="The child leaves this site’s roster. Their record and anything the guardian shared stay with the guardian; nothing is deleted."
        confirmLabel="End enrolment"
        destructive
        busy={end.isPending}
        onConfirm={() =>
          end.mutate(affiliationId, {
            onSuccess: () => {
              setConfirmEnd(false);
              toast({ title: 'Enrolment ended' });
            },
            onError: fail('Could not end the enrolment'),
          })
        }
      />
    </>
  );
}
