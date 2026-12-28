import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvailabilityBadge, CredentialBadge } from './badges';

describe('therapist badges', () => {
  it('maps credential statuses to the platform colours and falls back to Pending', () => {
    render(
      <>
        <CredentialBadge status="VERIFIED" />
        <CredentialBadge status="EXPIRED" size="md" />
        <CredentialBadge status="UNKNOWN" />
      </>,
    );
    expect(screen.getByText('Verified').className).toContain('bg-green-50');
    expect(screen.getByText('Expired').className).toContain('rounded-lg');
    expect(screen.getByText('Pending').className).toContain('bg-amber-50');
  });

  it('shows availability with a coloured dot', () => {
    render(<AvailabilityBadge status="busy" />);
    expect(screen.getByText('Busy').querySelector('span')?.className).toContain(
      'bg-amber-500',
    );
  });
});
