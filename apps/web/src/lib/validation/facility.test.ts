import { describe, expect, it } from 'vitest';
import {
  addStaffSchema,
  compact,
  createFacilitySchema,
  roomSchema,
  rosterChildSchema,
} from './facility';

describe('createFacilitySchema', () => {
  const base = {
    type: 'NURSERY',
    name: 'Little Acorns',
    licenseNo: '',
    licenseAuthority: '',
    emirate: '',
    address: '',
    phone: '',
    email: '',
  };

  it('accepts blanks for optional fields and compact() drops them', () => {
    const parsed = createFacilitySchema.parse(base);
    expect(compact(parsed)).toEqual({ type: 'NURSERY', name: 'Little Acorns' });
  });

  it('rejects a health authority on a nursery and accepts an education one', () => {
    expect(
      createFacilitySchema.safeParse({ ...base, licenseAuthority: 'DHA' })
        .success,
    ).toBe(false);
    expect(
      createFacilitySchema.safeParse({ ...base, licenseAuthority: 'KHDA' })
        .success,
    ).toBe(true);
    expect(
      createFacilitySchema.safeParse({
        ...base,
        type: 'CLINIC',
        licenseAuthority: 'DHA',
      }).success,
    ).toBe(true);
  });

  it('rejects unknown enum values and validates the email only when present', () => {
    expect(
      createFacilitySchema.safeParse({ ...base, emirate: 'LONDON' }).success,
    ).toBe(false);
    expect(
      createFacilitySchema.safeParse({ ...base, email: 'nope' }).success,
    ).toBe(false);
    expect(
      createFacilitySchema.safeParse({ ...base, email: 'site@org.ae' }).success,
    ).toBe(true);
  });
});

describe('roomSchema / addStaffSchema', () => {
  it('requires a room name', () => {
    expect(roomSchema.safeParse({ name: '', ageBandLabel: '' }).success).toBe(
      false,
    );
    expect(
      compact(roomSchema.parse({ name: 'Butterflies', ageBandLabel: '' })),
    ).toEqual({
      name: 'Butterflies',
    });
  });
  it('requires a known facility role', () => {
    expect(
      addStaffSchema.safeParse({ email: 'a@b.co', role: 'KEYWORKER' }).success,
    ).toBe(true);
    expect(
      addStaffSchema.safeParse({ email: 'a@b.co', role: 'JANITOR' }).success,
    ).toBe(false);
  });
});

describe('rosterChildSchema', () => {
  const base = {
    firstName: 'Aisha',
    dateOfBirth: '2023-05-01',
    gender: 'female',
    roomId: '',
    keyworkerId: '',
    guardianName: 'Fatima',
    guardianEmail: 'fatima@example.com',
    guardianPhone: '',
    guardianRelationship: '',
  };
  it('accepts a complete child', () => {
    const parsed = rosterChildSchema.parse(base);
    expect(parsed.gender).toBe('female');
    expect(compact(parsed).roomId).toBeUndefined();
  });
  it('rejects a future date of birth and an invalid gender', () => {
    expect(
      rosterChildSchema.safeParse({ ...base, dateOfBirth: '2999-01-01' })
        .success,
    ).toBe(false);
    expect(
      rosterChildSchema.safeParse({ ...base, gender: 'unknown' }).success,
    ).toBe(false);
  });
});
