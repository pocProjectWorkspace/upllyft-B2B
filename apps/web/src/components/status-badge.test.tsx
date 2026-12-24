import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  AffiliationBadge,
  ComplianceBadge,
  FacilityTypeBadge,
  OrgStatusBadge,
  RoleBadge,
} from './status-badge';

describe('status badges', () => {
  it('maps known statuses to labels and colours', () => {
    render(
      <>
        <OrgStatusBadge status="IN_REVIEW" />
        <ComplianceBadge status="SUSPENDED" />
        <AffiliationBadge status="PENDING_CONSENT" />
        <FacilityTypeBadge type="NURSERY" />
      </>,
    );
    expect(screen.getByText('In review').className).toContain('bg-blue-100');
    expect(screen.getByText('Suspended').className).toContain('bg-red-100');
    expect(screen.getByText('Awaiting consent').className).toContain(
      'bg-yellow-100',
    );
    expect(screen.getByText('Nursery').className).toContain('bg-purple-100');
  });

  it('falls back to a humanised grey badge for unknown values', () => {
    render(<OrgStatusBadge status="SOMETHING_NEW" />);
    const badge = screen.getByText('Something new');
    expect(badge.className).toContain('bg-gray-100');
  });

  it('highlights admin roles', () => {
    render(
      <>
        <RoleBadge role="OWNER" />
        <RoleBadge role="KEYWORKER" />
      </>,
    );
    expect(screen.getByText('Owner').className).toContain('bg-teal-100');
    expect(screen.getByText('Keyworker').className).toContain('bg-gray-100');
  });
});
