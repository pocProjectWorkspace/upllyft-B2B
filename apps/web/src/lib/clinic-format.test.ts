import { describe, expect, it } from 'vitest';
import { calculateAge, timeAgo } from './clinic-format';

const now = new Date('2026-12-25T12:00:00Z');

describe('calculateAge', () => {
  it('counts whole years, not reaching the birthday yet', () => {
    expect(calculateAge('2020-12-26', now)).toBe(5);
    expect(calculateAge('2020-12-25', now)).toBe(6);
  });
});

describe('timeAgo', () => {
  it('matches the platform buckets', () => {
    expect(timeAgo(null, now)).toBe('Never');
    expect(timeAgo('2026-12-25T01:00:00Z', now)).toBe('Today');
    expect(timeAgo('2026-12-24T01:00:00Z', now)).toBe('Yesterday');
    expect(timeAgo('2026-12-21T01:00:00Z', now)).toBe('4d ago');
    expect(timeAgo('2026-12-10T01:00:00Z', now)).toBe('2w ago');
    expect(timeAgo('2026-10-01T01:00:00Z', now)).toMatch(/Oct 1, 2026/);
  });
});
