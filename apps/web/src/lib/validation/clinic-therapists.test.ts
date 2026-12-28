import { describe, expect, it } from 'vitest';
import {
  ADD_THERAPIST_DEFAULTS,
  addTherapistSchema,
  licenceSchema,
  validateSessionTypeDrafts,
  validateSlots,
} from './clinic-therapists';

describe('addTherapistSchema', () => {
  it('needs a name and a valid email; the rest is optional', () => {
    expect(
      addTherapistSchema.safeParse({
        ...ADD_THERAPIST_DEFAULTS,
        name: 'Dr Sarah',
        email: 's@clinic.com',
      }).success,
    ).toBe(true);
    expect(
      addTherapistSchema.safeParse({
        ...ADD_THERAPIST_DEFAULTS,
        name: 'Dr Sarah',
      }).success,
    ).toBe(false);
    expect(
      addTherapistSchema.safeParse({
        ...ADD_THERAPIST_DEFAULTS,
        name: 'Dr Sarah',
        email: 'nope',
      }).success,
    ).toBe(false);
  });
});

describe('licenceSchema', () => {
  it('accepts a blank expiry and rejects garbage dates', () => {
    expect(
      licenceSchema.safeParse({
        licenceNumber: 'DHA-1',
        licenceExpiry: '',
        credentialStatus: 'VERIFIED',
      }).success,
    ).toBe(true);
    expect(
      licenceSchema.safeParse({
        licenceNumber: '',
        licenceExpiry: 'soon',
        credentialStatus: 'PENDING',
      }).success,
    ).toBe(false);
  });
});

describe('editor validators', () => {
  it('rejects slots that end before they start and empty session-type names', () => {
    expect(
      validateSlots([{ dayOfWeek: 1, startTime: '09:00', endTime: '17:00' }]),
    ).toBeNull();
    expect(
      validateSlots([{ dayOfWeek: 1, startTime: '17:00', endTime: '09:00' }]),
    ).toMatch(/end after/);
    expect(
      validateSessionTypeDrafts([
        { name: '', duration: 45, defaultPrice: 0, overridePrice: '' },
      ]),
    ).toMatch(/must have a name/);
    expect(
      validateSessionTypeDrafts([
        { name: 'OT', duration: 0, defaultPrice: 0, overridePrice: '' },
      ]),
    ).toMatch(/at least 1 minute/);
    expect(
      validateSessionTypeDrafts([
        { name: 'OT', duration: 45, defaultPrice: 10, overridePrice: '' },
      ]),
    ).toBeNull();
  });
});
