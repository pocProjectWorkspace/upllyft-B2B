import { describe, expect, it } from 'vitest';
import { formatAge, humanize, initialsOf, pluralize } from './format';

describe('humanize', () => {
  it('turns enum values into sentence case', () => {
    expect(humanize('CLINIC_GROUP')).toBe('Clinic group');
    expect(humanize('PENDING_CONSENT')).toBe('Pending consent');
    expect(humanize(null)).toBe('');
  });
});

describe('formatAge', () => {
  const now = new Date('2026-12-24T00:00:00Z');
  it('reports years and months', () => {
    expect(formatAge('2023-08-10', now)).toBe('3y 4m');
    expect(formatAge('2024-12-24', now)).toBe('2y');
    expect(formatAge('2026-07-01', now)).toBe('5m');
  });
  it('handles bad input', () => {
    expect(formatAge('not-a-date', now)).toBe('—');
    expect(formatAge(null, now)).toBe('—');
    expect(formatAge('2027-01-01', now)).toBe('—');
  });
});

describe('initialsOf / pluralize', () => {
  it('takes up to two initials', () => {
    expect(initialsOf('Priya Nair')).toBe('PN');
    expect(initialsOf('Butterflies')).toBe('B');
    expect(initialsOf('  ')).toBe('?');
  });
  it('pluralises with a default suffix', () => {
    expect(pluralize(1, 'facility', 'facilities')).toBe('1 facility');
    expect(pluralize(2, 'facility', 'facilities')).toBe('2 facilities');
    expect(pluralize(0, 'room')).toBe('0 rooms');
  });
});
