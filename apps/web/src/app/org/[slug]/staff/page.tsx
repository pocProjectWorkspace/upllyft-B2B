'use client';

import { useQueries } from '@tanstack/react-query';
import { getApiErrorMessage } from '@upllyft-b2b/api-client';
import type {
  FacilityMember,
  OrgInvitation,
  OrgMember,
} from '@upllyft-b2b/types';
import {
  Avatar,
  Button,
  Card,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from '@upllyft-b2b/ui';
import { FileSpreadsheet, Mail, MoreHorizontal, Users } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FilterBar } from '@/components/filter-bar';
import { InviteMemberForm } from '@/components/org/invite-member-form';
import { PageHeader } from '@/components/page-header';
import {
  MemberStatusBadge,
  OrgMemberStatusBadge,
  RoleBadge,
} from '@/components/status-badge';
import {
  useOrgInvitations,
  useOrgMemberActions,
  useOrgMembers,
  type OrgMemberAction,
} from '@/hooks/use-org-members';
import {
  useOrgAccess,
  useOrgFacilities,
  useOrganization,
} from '@/hooks/use-organizations';
import { facilityKeys, getFacilityMembers } from '@/lib/api/facilities';
import { FACILITY_ROLE_LABEL } from '@/lib/labels';
import { formatDate, formatRelative } from '@/lib/format';

type SiteStaffRow = FacilityMember & {
  facilityId: string;
  facilityName: string;
};

const ORG_ACTIONS: Record<
  OrgMemberAction,
  { label: string; title: string; description: string; destructive?: boolean }
> = {
  approve: {
    label: 'Approve',
    title: 'Approve this member?',
    description: 'They get access to the organisation workspace.',
  },
  reject: {
    label: 'Reject',
    title: 'Reject this request?',
    description: 'They are told their request was not approved.',
    destructive: true,
  },
  suspend: {
    label: 'Suspend',
    title: 'Suspend this member?',
    description: 'They keep their account but lose access until reactivated.',
    destructive: true,
  },
  deactivate: {
    label: 'Deactivate',
    title: 'Deactivate this member?',
    description:
      'They are removed from the organisation. You can reactivate them later.',
    destructive: true,
  },
  reactivate: {
    label: 'Reactivate',
    title: 'Reactivate this member?',
    description: 'They regain access to the organisation.',
  },
};

function actionsFor(status: OrgMember['status']): OrgMemberAction[] {
  switch (status) {
    case 'PENDING':
    case 'AWAITING_REVIEW':
      return ['approve', 'reject'];
    case 'ACTIVE':
      return ['suspend', 'deactivate'];
    case 'SUSPENDED':
      return ['reactivate', 'deactivate'];
    case 'DEACTIVATED':
    case 'REJECTED':
      return ['reactivate'];
    default:
      return [];
  }
}

export default function StaffPage() {
  const { slug } = useParams<{ slug: string }>();
  const { canManage } = useOrgAccess(slug);
  const org = useOrganization(slug);
  const facilities = useOrgFacilities(org.data?.id);
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff"
        description="Organisation members, pending invitations and the people working at each site."
        actions={
          canManage && (
            <Link
              href={`/org/${slug}/staff/import`}
              className="inline-flex items-center justify-center rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Import from spreadsheet
            </Link>
          )
        }
      />

      {canManage && (
        <Card className="p-6 space-y-3">
          <div>
            <h2 className="font-semibold text-gray-900">
              Invite to the organisation
            </h2>
            <p className="text-sm text-gray-500">
              Organisation members can see every site. Add people to a specific
              site from that site’s Staff tab.
            </p>
          </div>
          <InviteMemberForm slug={slug} showRole />
        </Card>
      )}

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or email…"
      />

      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members">Organisation members</TabsTrigger>
          <TabsTrigger value="sites">Site staff</TabsTrigger>
          {canManage && (
            <TabsTrigger value="invitations">Invitations</TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="members" className="mt-6">
          <OrgMembersTable slug={slug} canManage={canManage} query={q} />
        </TabsContent>
        <TabsContent value="sites" className="mt-6">
          <SiteStaffTable
            slug={slug}
            facilities={facilities.data}
            isLoadingFacilities={facilities.isPending}
            query={q}
          />
        </TabsContent>
        {canManage && (
          <TabsContent value="invitations" className="mt-6">
            <InvitationsTable slug={slug} query={q} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function OrgMembersTable({
  slug,
  canManage,
  query,
}: {
  slug: string;
  canManage: boolean;
  query: string;
}) {
  const { toast } = useToast();
  const members = useOrgMembers(slug);
  const { act } = useOrgMemberActions(slug);
  const [pending, setPending] = useState<{
    member: OrgMember;
    action: OrgMemberAction;
  } | null>(null);

  const rows = useMemo(
    () =>
      (members.data ?? []).filter(
        (m) =>
          !query ||
          (m.user.name ?? '').toLowerCase().includes(query) ||
          m.user.email.toLowerCase().includes(query),
      ),
    [members.data, query],
  );

  const columns: DataTableColumn<OrgMember>[] = [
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
    { key: 'role', header: 'Role', cell: (m) => <RoleBadge role={m.role} /> },
    {
      key: 'status',
      header: 'Status',
      cell: (m) => <OrgMemberStatusBadge status={m.status} />,
    },
    {
      key: 'joined',
      header: 'Joined',
      cell: (m) => (
        <span className="text-gray-500">{formatDate(m.joinedAt)}</span>
      ),
      className: 'hidden md:table-cell',
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            cell: (m: OrgMember) => {
              const options = actionsFor(m.status);
              if (options.length === 0) return null;
              return (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Actions for ${m.user.name ?? m.user.email}`}
                    >
                      <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {options.map((a) => (
                      <DropdownMenuItem
                        key={a}
                        className={
                          ORG_ACTIONS[a].destructive
                            ? 'text-red-600 focus:text-red-700'
                            : undefined
                        }
                        onSelect={() => setPending({ member: m, action: a })}
                      >
                        {ORG_ACTIONS[a].label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            },
            className: 'w-12 text-right',
          },
        ]
      : []),
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(m) => m.id}
        isLoading={members.isPending}
        isError={members.isError}
        error={members.error}
        onRetry={() => members.refetch()}
        caption="Organisation members"
        empty={
          <EmptyState
            icon={Users}
            title={query ? 'No members match' : 'No members yet'}
            description={
              query
                ? 'Try a different name or email.'
                : 'Invite colleagues above; they appear here once they accept.'
            }
          />
        }
      />
      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending ? ORG_ACTIONS[pending.action].title : ''}
        description={
          pending ? ORG_ACTIONS[pending.action].description : undefined
        }
        confirmLabel={pending ? ORG_ACTIONS[pending.action].label : 'Confirm'}
        destructive={pending ? ORG_ACTIONS[pending.action].destructive : false}
        busy={act.isPending}
        onConfirm={() =>
          pending &&
          act.mutate(
            { action: pending.action, memberId: pending.member.id },
            {
              onSuccess: () => {
                setPending(null);
                toast({
                  title: `${ORG_ACTIONS[pending.action].label}d`,
                  variant: 'success',
                });
              },
              onError: (err) =>
                toast({
                  title: getApiErrorMessage(err, 'Could not update the member'),
                  variant: 'destructive',
                }),
            },
          )
        }
      />
    </>
  );
}

/* ------------------------------------------------------------------ */

function SiteStaffTable({
  slug,
  facilities,
  isLoadingFacilities,
  query,
}: {
  slug: string;
  facilities: { id: string; name: string }[];
  isLoadingFacilities: boolean;
  query: string;
}) {
  const queries = useQueries({
    queries: facilities.map((f) => ({
      queryKey: facilityKeys.members(f.id),
      queryFn: () => getFacilityMembers(f.id),
    })),
  });
  const isLoading = isLoadingFacilities || queries.some((q) => q.isPending);
  const failed = queries.find((q) => q.isError);
  const rows: SiteStaffRow[] = useMemo(
    () =>
      queries
        .flatMap((q, i) =>
          (q.data ?? []).map((m) => ({
            ...m,
            facilityId: facilities[i].id,
            facilityName: facilities[i].name,
          })),
        )
        .filter(
          (m) =>
            !query ||
            (m.user.name ?? '').toLowerCase().includes(query) ||
            m.user.email.toLowerCase().includes(query) ||
            m.facilityName.toLowerCase().includes(query),
        ),
    [queries, facilities, query],
  );

  const columns: DataTableColumn<SiteStaffRow>[] = [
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
      key: 'site',
      header: 'Site',
      cell: (m) => (
        <Link
          href={`/org/${slug}/facilities/${m.facilityId}?tab=staff`}
          className="text-gray-900 hover:text-teal-700"
        >
          {m.facilityName}
        </Link>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      cell: (m) => (
        <span className="text-gray-700">{FACILITY_ROLE_LABEL[m.role]}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (m) => <MemberStatusBadge status={m.status} />,
    },
    {
      key: 'since',
      header: 'Since',
      cell: (m) => (
        <span className="text-gray-500">{formatDate(m.createdAt)}</span>
      ),
      className: 'hidden md:table-cell',
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(m) => `${m.facilityId}:${m.id}`}
      isLoading={isLoading}
      isError={!!failed}
      error={failed?.error}
      onRetry={() => queries.forEach((q) => q.refetch())}
      caption="Site staff"
      empty={
        <EmptyState
          icon={Users}
          title={
            query
              ? 'No site staff match'
              : facilities.length === 0
                ? 'No sites yet'
                : 'No site staff yet'
          }
          description={
            facilities.length === 0 ? (
              <>
                Add a site first, then add its staff from the site’s Staff tab.{' '}
                <Link
                  href={`/org/${slug}/facilities`}
                  className="text-teal-700 font-medium hover:underline"
                >
                  Go to facilities
                </Link>
              </>
            ) : (
              'Open a site and use its Staff tab to add people.'
            )
          }
        />
      }
    />
  );
}

/* ------------------------------------------------------------------ */

function InvitationsTable({ slug, query }: { slug: string; query: string }) {
  const { toast } = useToast();
  const invitations = useOrgInvitations(slug);
  const { revokeInvitation } = useOrgMemberActions(slug);
  const [revoking, setRevoking] = useState<OrgInvitation | null>(null);
  const rows = useMemo(
    () =>
      (invitations.data ?? []).filter(
        (i) =>
          !query ||
          i.email.toLowerCase().includes(query) ||
          (i.name ?? '').toLowerCase().includes(query),
      ),
    [invitations.data, query],
  );

  const columns: DataTableColumn<OrgInvitation>[] = [
    {
      key: 'email',
      header: 'Invitee',
      cell: (i) => (
        <div className="min-w-0">
          <p className="font-medium text-gray-900 truncate">
            {i.name || i.email}
          </p>
          {i.name && (
            <p className="text-xs text-gray-500 truncate">{i.email}</p>
          )}
        </div>
      ),
    },
    { key: 'role', header: 'Role', cell: (i) => <RoleBadge role={i.role} /> },
    {
      key: 'sent',
      header: 'Sent',
      cell: (i) => (
        <span className="text-gray-500">{formatRelative(i.createdAt)}</span>
      ),
      className: 'hidden sm:table-cell',
    },
    {
      key: 'expires',
      header: 'Expires',
      cell: (i) => (
        <span className="text-gray-500">{formatDate(i.expiresAt)}</span>
      ),
      className: 'hidden md:table-cell',
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      cell: (i) => (
        <Button variant="ghost" size="sm" onClick={() => setRevoking(i)}>
          Revoke
        </Button>
      ),
      className: 'w-20 text-right',
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(i) => i.id}
        isLoading={invitations.isPending}
        isError={invitations.isError}
        error={invitations.error}
        onRetry={() => invitations.refetch()}
        caption="Pending invitations"
        empty={
          <EmptyState
            icon={Mail}
            title="No pending invitations"
            description="Everyone you have invited has responded."
          />
        }
      />
      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(o) => !o && setRevoking(null)}
        title={`Revoke the invitation to ${revoking?.email ?? ''}?`}
        description="The link in their email stops working. You can invite them again later."
        confirmLabel="Revoke"
        destructive
        busy={revokeInvitation.isPending}
        onConfirm={() =>
          revoking &&
          revokeInvitation.mutate(revoking.id, {
            onSuccess: () => {
              setRevoking(null);
              toast({ title: 'Invitation revoked' });
            },
            onError: (err) =>
              toast({
                title: getApiErrorMessage(err, 'Could not revoke'),
                variant: 'destructive',
              }),
          })
        }
      />
    </>
  );
}
