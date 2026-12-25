import type { PaginatedList, PatientListItem } from '@upllyft-b2b/types';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithQuery } from '@/test/render';
import PatientsPage from './page';

const navigation = vi.hoisted(() => ({
  params: { slug: 'demo', facilityId: 'fac-1' },
  search: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  useParams: () => navigation.params,
  useSearchParams: () => navigation.search,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const access = vi.hoisted(() => ({ canManageClinic: true }));
vi.mock('@/hooks/use-clinic-access', () => ({
  useClinicAccess: () => access,
}));

const api = vi.hoisted(() => ({
  getPatients: vi.fn(),
  getTherapistOptions: vi.fn(),
}));
vi.mock('@/lib/api/clinic-patients', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api/clinic-patients')>()),
  getPatients: api.getPatients,
  getTherapistOptions: api.getTherapistOptions,
}));

function patient(over: Partial<PatientListItem>): PatientListItem {
  return {
    id: 'c1',
    firstName: 'Ahmed',
    lastName: 'Al-Rashid',
    nickname: null,
    dateOfBirth: '2020-03-04',
    gender: 'Male',
    clinicStatus: 'ACTIVE',
    createdAt: '2026-12-01T00:00:00Z',
    conditions: [],
    parent: {
      id: 'p1',
      name: 'Mohammed Al-Rashid',
      email: 'm@example.com',
      phone: null,
      avatar: null,
    },
    assignedTherapist: null,
    activeCaseCount: 0,
    lastActivity: null,
    latestScreening: null,
    ...over,
  };
}

function list(
  data: PatientListItem[],
  total = data.length,
): PaginatedList<PatientListItem> {
  return { data, meta: { total, page: 1, limit: 20, totalPages: 1 } };
}

describe('clinic patients page', () => {
  beforeEach(() => {
    api.getPatients.mockReset();
    api.getTherapistOptions.mockReset().mockResolvedValue([]);
    navigation.search = new URLSearchParams();
    access.canManageClinic = true;
  });

  it('renders the table with status, therapist and the registered count', async () => {
    api.getPatients.mockResolvedValue(
      list([
        patient({}),
        patient({
          id: 'c2',
          firstName: 'Sara',
          lastName: null,
          clinicStatus: 'INTAKE',
          assignedTherapist: { id: 't1', name: 'Dr Lina', avatar: null },
        }),
      ]),
    );
    renderWithQuery(<PatientsPage />);

    expect(await screen.findByText('Ahmed Al-Rashid')).toBeInTheDocument();
    expect(screen.getByText('2 patients registered')).toBeInTheDocument();
    expect(screen.getByText('Dr Lina')).toBeInTheDocument();
    expect(screen.getByText('Unassigned')).toBeInTheDocument();
    expect(api.getPatients).toHaveBeenCalledWith(
      'fac-1',
      expect.objectContaining({ page: 1, limit: 20 }),
    );
    // Rows link into the facility-scoped detail route.
    expect(
      screen.getByRole('link', { name: /Ahmed Al-Rashid/ }),
    ).toHaveAttribute('href', '/org/demo/clinic/fac-1/patients/c1');
  });

  it('switches to the intake card grid when Intake Queue is pressed', async () => {
    api.getPatients.mockResolvedValue(
      list([patient({ clinicStatus: 'INTAKE' })]),
    );
    renderWithQuery(<PatientsPage />);
    await screen.findByText('Ahmed Al-Rashid');

    await userEvent.click(screen.getByRole('button', { name: /Intake Queue/ }));

    await waitFor(() =>
      expect(api.getPatients).toHaveBeenLastCalledWith(
        'fac-1',
        expect.objectContaining({ status: ['INTAKE'] }),
      ),
    );
    expect(
      await screen.findByRole('button', { name: /Assign & Create Case/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('honours ?status= from the dashboard and hides admin actions for staff', async () => {
    navigation.search = new URLSearchParams('status=ACTIVE');
    access.canManageClinic = false;
    api.getPatients.mockResolvedValue(list([patient({})]));
    renderWithQuery(<PatientsPage />);
    await screen.findByText('Ahmed Al-Rashid');

    expect(api.getPatients).toHaveBeenCalledWith(
      'fac-1',
      expect.objectContaining({ status: ['ACTIVE'] }),
    );
    expect(
      screen.queryByRole('button', { name: /New Patient/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Assign$/ }),
    ).not.toBeInTheDocument();
  });

  it('shows the empty state and an error state with retry', async () => {
    api.getPatients.mockResolvedValueOnce(list([]));
    const { unmount } = renderWithQuery(<PatientsPage />);
    expect(await screen.findByText('No patients yet')).toBeInTheDocument();
    unmount();

    api.getPatients.mockRejectedValueOnce(new Error('boom'));
    renderWithQuery(<PatientsPage />);
    expect(
      await screen.findByText(/couldn’t load this clinic’s patients/i),
    ).toBeInTheDocument();
  });
});
