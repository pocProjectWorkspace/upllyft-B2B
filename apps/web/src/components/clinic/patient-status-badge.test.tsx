import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PatientStatusBadge } from './patient-status-badge';

describe('PatientStatusBadge', () => {
  it('uses the platform colour map', () => {
    render(
      <>
        <PatientStatusBadge status="INTAKE" />
        <PatientStatusBadge status="ACTIVE" />
        <PatientStatusBadge status="ON_HOLD" />
        <PatientStatusBadge status="DISCHARGED" />
      </>,
    );
    expect(screen.getByText('Intake').className).toContain('bg-amber-50');
    expect(screen.getByText('Active').className).toContain('bg-green-50');
    expect(screen.getByText('On Hold').className).toContain('bg-gray-50');
    expect(screen.getByText('Discharged').className).toContain('bg-red-50');
  });

  it('falls back to Intake for an unknown status', () => {
    render(<PatientStatusBadge status="SOMETHING" />);
    expect(screen.getByText('Intake')).toBeInTheDocument();
  });
});
