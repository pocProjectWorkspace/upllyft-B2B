import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RosterChild } from '@upllyft-b2b/types';
import { renderWithQuery } from '@/test/render';

const end = { mutate: vi.fn(), isPending: false };
const requestScreening = { mutate: vi.fn(), isPending: false };
const resendClaimLink = { mutate: vi.fn(), isPending: false };
vi.mock('@/hooks/use-facilities', () => ({
  useRosterMutations: () => ({
    end,
    requestScreening,
    resendClaimLink,
    place: { mutate: vi.fn(), isPending: false },
  }),
  useRooms: () => ({ data: [], isPending: false, isError: false }),
  useFacilityMembers: () => ({ data: [], isPending: false, isError: false }),
}));

import { RosterTable, type RosterRow } from './roster-table';

const child = (over: Partial<RosterChild>): RosterRow => ({
  childId: 'c1',
  firstName: 'Aisha',
  dateOfBirth: '2023-05-01',
  gender: 'female',
  affiliationId: 'a1',
  affiliationStatus: 'PENDING_CONSENT',
  room: { id: 'r1', name: 'Sunflowers' },
  keyworker: null,
  consentGranted: false,
  screeningConsentGranted: false,
  guardian: { name: 'Fatima', email: 'fatima@example.com', onPlatform: false },
  claim: null,
  facilityId: 'f1',
  facilityName: 'Little Explorers',
  ...over,
});

describe('RosterTable', () => {
  it('shows a locked badge and guardian hint until consent is granted', () => {
    renderWithQuery(<RosterTable rows={[child({})]} canManage={false} />);
    expect(screen.getByText('Locked')).toBeInTheDocument();
    expect(screen.getByText('Awaiting consent')).toBeInTheDocument();
    expect(screen.getByText(/not on Upllyft yet/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /actions for/i }),
    ).not.toBeInTheDocument();
  });

  it('distinguishes observe and screening consent', () => {
    renderWithQuery(
      <RosterTable
        rows={[
          child({
            childId: 'c2',
            consentGranted: true,
            screeningConsentGranted: false,
            affiliationStatus: 'ACTIVE',
          }),
        ]}
        canManage={false}
      />,
    );
    expect(screen.getByText('Observe')).toBeInTheDocument();
    expect(screen.getByText('No screening')).toBeInTheDocument();
  });

  it('offers the right actions and confirms before ending an enrolment', async () => {
    renderWithQuery(<RosterTable rows={[child({})]} canManage />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Actions for Aisha' }),
    );
    expect(
      await screen.findByText('Re-send guardian link'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Request screening consent'),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Change room or keyworker')).toBeInTheDocument();

    await userEvent.click(screen.getByText('End enrolment'));
    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'End Aisha’s enrolment?',
    );
    expect(end.mutate).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: 'End enrolment' }),
    );
    expect(end.mutate).toHaveBeenCalledWith('a1', expect.anything());
  });

  it('renders the empty state with its action', () => {
    renderWithQuery(
      <RosterTable
        rows={[]}
        canManage
        emptyAction={<button>Add a child</button>}
      />,
    );
    expect(
      screen.getByText('No children on the roster yet'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Add a child' }),
    ).toBeInTheDocument();
  });
});
