import type { TherapistListItem } from '@upllyft-b2b/types';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithQuery } from '@/test/render';
import TherapistsPage from './page';

vi.mock('next/navigation', () => ({
  useParams: () => ({ slug: 'demo', facilityId: 'fac-1' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const access = vi.hoisted(() => ({ canManageClinic: true }));
vi.mock('@/hooks/use-clinic-access', () => ({ useClinicAccess: () => access }));

const api = vi.hoisted(() => ({ getTherapistDirectory: vi.fn() }));
vi.mock('@/lib/api/clinic-therapists', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/clinic-therapists')>()),
  getTherapistDirectory: api.getTherapistDirectory,
}));

function therapist(over: Partial<TherapistListItem>): TherapistListItem {
  return {
    id: 'tp-1',
    userId: 'u-1',
    name: 'Dr. Sarah Thomas',
    email: 'sarah@clinic.com',
    avatar: null,
    phone: null,
    bio: null,
    title: 'Speech Therapist',
    specializations: ['Speech & Language Therapy', 'Occupational Therapy'],
    credentials: [],
    yearsExperience: 5,
    languages: ['English'],
    overallRating: 4.6,
    totalSessions: 40,
    acceptingBookings: true,
    credentialStatus: 'VERIFIED',
    licenceNumber: null,
    licenceExpiry: null,
    activeCaseCount: 3,
    todayAppointments: 2,
    availabilityStatus: 'available',
    joinedAt: '2026-01-01T00:00:00Z',
    ...over,
  };
}

describe('clinic therapists page', () => {
  beforeEach(() => {
    api.getTherapistDirectory.mockReset();
    access.canManageClinic = true;
  });

  it('renders the card grid with badges, stats and facility-scoped links', async () => {
    api.getTherapistDirectory.mockResolvedValue([
      therapist({}),
      therapist({
        id: 'tp-2',
        name: 'Dr. Omar',
        credentialStatus: 'PENDING',
        availabilityStatus: 'off',
        overallRating: 0,
      }),
    ]);
    renderWithQuery(<TherapistsPage />);

    expect(await screen.findByText('Dr. Sarah Thomas')).toBeInTheDocument();
    expect(screen.getByText('2 therapists registered')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Off Today')).toBeInTheDocument();
    expect(screen.getByText('4.6')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Dr\. Sarah Thomas/ }),
    ).toHaveAttribute('href', '/org/demo/clinic/fac-1/therapists/tp-1');
    expect(screen.getByRole('link', { name: /View Schedule/ })).toHaveAttribute(
      'href',
      '/org/demo/clinic/fac-1/therapists/schedule',
    );
    expect(api.getTherapistDirectory).toHaveBeenCalledWith(
      'fac-1',
      expect.any(Object),
    );
  });

  it('filters by credential status and shows the chip', async () => {
    api.getTherapistDirectory.mockResolvedValue([therapist({})]);
    renderWithQuery(<TherapistsPage />);
    await screen.findByText('Dr. Sarah Thomas');

    await userEvent.click(screen.getByRole('button', { name: /Filters/ }));
    await userEvent.selectOptions(
      screen.getByLabelText('Credential Status'),
      'EXPIRED',
    );

    await waitFor(() =>
      expect(api.getTherapistDirectory).toHaveBeenLastCalledWith(
        'fac-1',
        expect.objectContaining({ credentialStatus: 'EXPIRED' }),
      ),
    );
    await userEvent.click(screen.getByRole('button', { name: /Filters/ }));
    expect(
      screen.getByRole('button', { name: /Remove Expired filter/ }),
    ).toBeInTheDocument();
  });

  it('hides Add Therapist from staff and shows the empty state', async () => {
    access.canManageClinic = false;
    api.getTherapistDirectory.mockResolvedValue([]);
    renderWithQuery(<TherapistsPage />);

    expect(await screen.findByText('No therapists yet')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Add Therapist/ }),
    ).not.toBeInTheDocument();
  });
});
