import { describe, expect, it } from 'vitest';
import { WALKIN_DEFAULTS, walkinPatientSchema } from './clinic';

describe('walkinPatientSchema', () => {
  const valid = {
    ...WALKIN_DEFAULTS,
    firstName: 'Ahmed',
    lastName: 'Al-Rashid',
    dateOfBirth: '2020-03-04',
    guardianName: 'Mohammed Al-Rashid',
    guardianPhone: '+971 50 123 4567',
  };

  it('accepts the platform’s required set with optional email blank', () => {
    expect(walkinPatientSchema.safeParse(valid).success).toBe(true);
  });

  it('requires first name, last name, date of birth, guardian name and phone', () => {
    for (const key of [
      'firstName',
      'lastName',
      'dateOfBirth',
      'guardianName',
      'guardianPhone',
    ] as const) {
      expect(
        walkinPatientSchema.safeParse({ ...valid, [key]: '' }).success,
      ).toBe(false);
    }
  });

  it('rejects a future date of birth and a malformed guardian email', () => {
    expect(
      walkinPatientSchema.safeParse({ ...valid, dateOfBirth: '2999-01-01' })
        .success,
    ).toBe(false);
    expect(
      walkinPatientSchema.safeParse({ ...valid, guardianEmail: 'nope' })
        .success,
    ).toBe(false);
    expect(
      walkinPatientSchema.safeParse({
        ...valid,
        guardianEmail: 'p@example.com',
      }).success,
    ).toBe(true);
  });
});
