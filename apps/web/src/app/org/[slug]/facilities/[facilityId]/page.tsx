'use client';

import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type { FacilityMember, Room } from '@upllyft-b2b/types';
import {
  Avatar,
  Button,
  Card,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from '@upllyft-b2b/ui';
import {
  ArrowLeft,
  DoorOpen,
  Pencil,
  Plus,
  Stethoscope,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { AddStaffDialog } from '@/components/facilities/add-staff-dialog';
import { FacilityFormDialog } from '@/components/facilities/facility-form-dialog';
import { RoomFormDialog } from '@/components/facilities/room-form-dialog';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { AddChildDialog } from '@/components/roster/add-child-dialog';
import { RosterTable } from '@/components/roster/roster-table';
import { DetailSkeleton } from '@/components/skeletons';
import {
  ComplianceBadge,
  FacilityTypeBadge,
  MemberStatusBadge,
} from '@/components/status-badge';
import {
  useFacility,
  useFacilityMembers,
  useRoomMutations,
  useRoster,
  useRooms,
  useStaffMutations,
} from '@/hooks/use-facilities';
import { useOrgAccess } from '@/hooks/use-organizations';
import { rolesForFacilityType } from '@/components/facilities/add-staff-dialog';
import {
  EMIRATE_LABEL,
  FACILITY_ROLE_LABEL,
  LICENSE_AUTHORITY_LABEL,
} from '@/lib/labels';
import { formatDate, pluralize } from '@/lib/format';

const TABS = ['overview', 'staff', 'rooms', 'children'] as const;
type Tab = (typeof TABS)[number];

function FacilityDetailPage() {
  const { slug, facilityId } = useParams<{
    slug: string;
    facilityId: string;
  }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get('tab');
  const [tab, setTab] = useState<Tab>(
    TABS.includes(requested as Tab) ? (requested as Tab) : 'overview',
  );
  const { canManage } = useOrgAccess(slug);
  const facility = useFacility(facilityId);
  const [editing, setEditing] = useState(false);

  if (facility.isPending) return <DetailSkeleton bare />;
  if (facility.isError) {
    return (
      <div className="py-10 flex justify-center">
        <ErrorState
          title="We couldn’t load this site"
          description="It may not exist, or you may not be a member of it."
          error={facility.error}
          onRetry={() => facility.refetch()}
          homeHref={`/org/${slug}/facilities`}
          homeLabel="Back to facilities"
        />
      </div>
    );
  }
  const f = facility.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link
            href={`/org/${slug}/facilities`}
            className="inline-flex items-center gap-1 hover:text-teal-700"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Facilities
          </Link>
        }
        title={f.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <FacilityTypeBadge type={f.type} />
            <ComplianceBadge status={f.complianceStatus} />
            {f.emirate && (
              <span className="text-sm text-gray-500">
                {EMIRATE_LABEL[f.emirate]}
              </span>
            )}
          </span>
        }
        actions={
          <>
            {f.type === 'CLINIC' && (
              <Link
                href={`/org/${slug}/clinic/${facilityId}`}
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 px-4 py-2 text-sm font-medium text-white shadow-md hover:from-teal-600 hover:to-teal-700 hover:shadow-lg transition-all"
              >
                <Stethoscope className="w-4 h-4 mr-1.5" aria-hidden="true" />
                Open clinic workspace
              </Link>
            )}
            {canManage && (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil className="w-4 h-4 mr-1.5" aria-hidden="true" />
                Edit site
              </Button>
            )}
          </>
        }
      />

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as Tab);
          router.replace(`/org/${slug}/facilities/${facilityId}?tab=${v}`, {
            scroll: false,
          });
        }}
      >
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="staff">Staff</TabsTrigger>
          <TabsTrigger value="rooms">Rooms</TabsTrigger>
          <TabsTrigger value="children">Children</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <OverviewTab
            facility={f}
            onEdit={canManage ? () => setEditing(true) : undefined}
          />
        </TabsContent>
        <TabsContent value="staff" className="mt-6">
          <StaffTab
            facilityId={f.id}
            facilityType={f.type}
            canManage={canManage}
          />
        </TabsContent>
        <TabsContent value="rooms" className="mt-6">
          <RoomsTab facilityId={f.id} canManage={canManage} />
        </TabsContent>
        <TabsContent value="children" className="mt-6">
          <ChildrenTab
            facilityId={f.id}
            facilityName={f.name}
            canManage={canManage}
          />
        </TabsContent>
      </Tabs>

      <FacilityFormDialog
        mode="edit"
        facility={f}
        open={editing}
        onOpenChange={setEditing}
      />
    </div>
  );
}

export default function FacilityDetailPageWithParams() {
  return (
    <Suspense fallback={<DetailSkeleton bare />}>
      <FacilityDetailPage />
    </Suspense>
  );
}

/* ------------------------------------------------------------------ */

function OverviewTab({
  facility: f,
  onEdit,
}: {
  facility: ReturnType<typeof useFacility>['data'] & object;
  onEdit?: () => void;
}) {
  const caps = f.capabilities;
  const capRows: Array<[string, boolean]> = [
    ['Record observations', caps.canObserve],
    ['Run developmental screenings', caps.canScreen],
    ['Raise a concern / refer', caps.canRaiseConcern],
    ['Open clinical cases', caps.canCreateCase],
    ['Write clinical notes', caps.canWriteClinicalNotes],
    ['Record a diagnosis', caps.canDiagnose],
    ['Invoice families', caps.canBill],
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-gray-900">Details</h2>
          {onEdit && (
            <Button variant="ghost" size="sm" onClick={onEdit}>
              Edit
            </Button>
          )}
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <Detail
            label="Licensing authority"
            value={
              f.licenseAuthority
                ? LICENSE_AUTHORITY_LABEL[f.licenseAuthority]
                : null
            }
          />
          <Detail label="Licence number" value={f.licenseNo} />
          <Detail
            label="Emirate"
            value={f.emirate ? EMIRATE_LABEL[f.emirate] : null}
          />
          <Detail label="Organisation" value={f.organization.name} />
          <Detail label="Address" value={f.address} />
          <Detail label="Phone" value={f.phone} />
          <Detail label="Email" value={f.email} />
          <Detail label="Rooms" value={pluralize(f.rooms.length, 'room')} />
        </dl>
      </Card>
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          What this site may do
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Set by site type, not by configuration. A nursery can never see beyond
          a clinical summary.
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {capRows.map(([label, allowed]) => (
            <li key={label} className="flex items-center justify-between gap-3">
              <span className={allowed ? 'text-gray-900' : 'text-gray-400'}>
                {label}
              </span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${allowed ? 'bg-teal-50 text-teal-700' : 'bg-gray-100 text-gray-500'}`}
              >
                {allowed ? 'Yes' : 'No'}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-gray-500">
          Most a family can share with this site:{' '}
          <strong className="text-gray-700">
            {caps.maxDataScope.replace(/_/g, ' ').toLowerCase()}
          </strong>
          .
        </p>
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-gray-900">
        {value || <span className="text-gray-400">—</span>}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function StaffTab({
  facilityId,
  facilityType,
  canManage,
}: {
  facilityId: string;
  facilityType: 'CLINIC' | 'NURSERY' | 'SCHOOL';
  canManage: boolean;
}) {
  const { toast } = useToast();
  const members = useFacilityMembers(facilityId);
  const { changeRole, remove } = useStaffMutations(facilityId);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<FacilityMember | null>(null);
  const roles = rolesForFacilityType(facilityType);

  const columns: DataTableColumn<FacilityMember>[] = [
    {
      key: 'person',
      header: 'Person',
      cell: (m) => (
        <div className="flex items-center gap-3">
          <Avatar
            src={m.user.image ?? undefined}
            name={m.user.name ?? m.user.email}
            size="sm"
          />
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">
              {m.user.name ?? m.user.email}
            </p>
            <p className="text-xs text-gray-500 truncate">{m.user.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      cell: (m) =>
        canManage ? (
          <NativeSelect
            value={m.role}
            aria-label={`Role for ${m.user.name ?? m.user.email}`}
            className="w-44 py-1.5"
            disabled={changeRole.isPending}
            onChange={(e) =>
              changeRole.mutate(
                {
                  memberId: m.id,
                  role: e.target.value as FacilityMember['role'],
                },
                {
                  onSuccess: () =>
                    toast({ title: 'Role updated', variant: 'success' }),
                  onError: (err) =>
                    toast({
                      title: getApiErrorMessage(
                        err,
                        'Could not change the role',
                      ),
                      variant: 'destructive',
                    }),
                },
              )
            }
          >
            {(roles.includes(m.role) ? roles : [m.role, ...roles]).map((r) => (
              <option key={r} value={r}>
                {FACILITY_ROLE_LABEL[r]}
              </option>
            ))}
          </NativeSelect>
        ) : (
          <span className="text-gray-700">{FACILITY_ROLE_LABEL[m.role]}</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (m) => <MemberStatusBadge status={m.status} />,
    },
    {
      key: 'rooms',
      header: 'Rooms · Keyworker for',
      cell: (m) => (
        <span className="text-gray-700">
          {m.rooms.length ? (
            m.rooms.map((r) => r.name).join(', ')
          ) : (
            <span className="text-gray-400">—</span>
          )}
          <span className="text-gray-400"> · {m._count.keyworkerFor}</span>
        </span>
      ),
      className: 'hidden md:table-cell',
    },
    {
      key: 'since',
      header: 'Since',
      cell: (m) => (
        <span className="text-gray-500">{formatDate(m.createdAt)}</span>
      ),
      className: 'hidden lg:table-cell',
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            cell: (m: FacilityMember) => (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove ${m.user.name ?? m.user.email}`}
                onClick={() => setRemoving(m)}
              >
                <Trash2
                  className="w-4 h-4 text-gray-400 hover:text-red-600"
                  aria-hidden="true"
                />
              </Button>
            ),
            className: 'w-12 text-right',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Staff at this site
        </h2>
        {canManage && (
          <Button onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Add staff
          </Button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={members.data}
        rowKey={(m) => m.id}
        isLoading={members.isPending}
        isError={members.isError}
        error={members.error}
        onRetry={() => members.refetch()}
        caption="Facility staff"
        empty={
          <EmptyState
            icon={Users}
            title="No staff yet"
            description="Add the people who work here. They need an Upllyft account first."
            action={
              canManage && (
                <Button onClick={() => setAdding(true)}>Add staff</Button>
              )
            }
          />
        }
      />
      <AddStaffDialog
        facilityId={facilityId}
        facilityType={facilityType}
        open={adding}
        onOpenChange={setAdding}
      />
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Remove ${removing?.user.name ?? removing?.user.email ?? 'this person'} from the site?`}
        description="They lose access to this site’s roster and records. Their Upllyft account is unaffected."
        confirmLabel="Remove"
        destructive
        busy={remove.isPending}
        onConfirm={() =>
          removing &&
          remove.mutate(removing.id, {
            onSuccess: () => {
              setRemoving(null);
              toast({ title: 'Staff member removed' });
            },
            onError: (err) =>
              toast({
                title: getApiErrorMessage(err, 'Could not remove'),
                variant: 'destructive',
              }),
          })
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function RoomsTab({
  facilityId,
  canManage,
}: {
  facilityId: string;
  canManage: boolean;
}) {
  const { toast } = useToast();
  const rooms = useRooms(facilityId);
  const { remove } = useRoomMutations(facilityId);
  const [editing, setEditing] = useState<Room | null | 'new'>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);

  const columns: DataTableColumn<Room>[] = [
    {
      key: 'name',
      header: 'Room',
      cell: (r) => <span className="font-medium text-gray-900">{r.name}</span>,
    },
    {
      key: 'age',
      header: 'Age band',
      cell: (r) => (
        <span className="text-gray-700">
          {r.ageBandLabel ?? <span className="text-gray-400">—</span>}
        </span>
      ),
    },
    {
      key: 'staff',
      header: 'Staff',
      cell: (r) => (
        <span className="text-gray-700">
          {r.staff?.length ? (
            r.staff.map((s) => s.user.name ?? 'Unnamed').join(', ')
          ) : (
            <span className="text-gray-400">—</span>
          )}
        </span>
      ),
      className: 'hidden md:table-cell',
    },
    {
      key: 'children',
      header: 'Children',
      cell: (r) => (
        <span className="text-gray-700">{r._count?.affiliations ?? 0}</span>
      ),
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            cell: (r: Room) => (
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Edit ${r.name}`}
                  onClick={() => setEditing(r)}
                >
                  <Pencil
                    className="w-4 h-4 text-gray-400"
                    aria-hidden="true"
                  />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${r.name}`}
                  onClick={() => setDeleting(r)}
                >
                  <Trash2
                    className="w-4 h-4 text-gray-400 hover:text-red-600"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            ),
            className: 'w-24',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-gray-900">Rooms</h2>
        {canManage && (
          <Button onClick={() => setEditing('new')}>
            <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Add room
          </Button>
        )}
      </div>
      <DataTable
        columns={columns}
        rows={rooms.data}
        rowKey={(r) => r.id}
        isLoading={rooms.isPending}
        isError={rooms.isError}
        error={rooms.error}
        onRetry={() => rooms.refetch()}
        caption="Rooms"
        empty={
          <EmptyState
            icon={DoorOpen}
            title="No rooms yet"
            description="Rooms group children and their keyworkers, like “Butterflies” or “Year 1”."
            action={
              canManage && (
                <Button onClick={() => setEditing('new')}>Add a room</Button>
              )
            }
          />
        }
      />
      <RoomFormDialog
        facilityId={facilityId}
        room={editing === 'new' ? null : editing}
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'this room'}?`}
        description="Children in it stay on the roster without a room."
        confirmLabel="Delete room"
        destructive
        busy={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(null);
              toast({ title: 'Room deleted' });
            },
            onError: (err) =>
              toast({
                title: getApiErrorMessage(err, 'Could not delete the room'),
                variant: 'destructive',
              }),
          })
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ChildrenTab({
  facilityId,
  facilityName,
  canManage,
}: {
  facilityId: string;
  facilityName: string;
  canManage: boolean;
}) {
  const roster = useRoster(facilityId);
  const rooms = useRooms(facilityId, canManage);
  const staff = useFacilityMembers(facilityId, canManage);
  const [adding, setAdding] = useState(false);
  const rows = roster.data?.map((r) => ({ ...r, facilityId, facilityName }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Children on the roster
        </h2>
        {canManage && (
          <Button onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Add child
          </Button>
        )}
      </div>
      <RosterTable
        rows={rows}
        isLoading={roster.isPending}
        isError={roster.isError}
        error={roster.error}
        onRetry={() => roster.refetch()}
        canManage={canManage}
        emptyAction={
          canManage && (
            <Button onClick={() => setAdding(true)}>Add a child</Button>
          )
        }
      />
      {canManage && (
        <AddChildDialog
          facilityId={facilityId}
          rooms={rooms.data ?? []}
          staff={staff.data ?? []}
          open={adding}
          onOpenChange={setAdding}
        />
      )}
    </div>
  );
}
