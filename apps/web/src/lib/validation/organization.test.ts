import { describe, expect, it } from 'vitest';
import {
  compact,
  hexColor,
  inviteMemberSchema,
  orgSettingsSchema,
  setupContactSchema,
  setupProfileSchema,
} from './organization';

describe('setupProfileSchema', () => {
  it('requires a description and accepts an empty or valid website', () => {
    expect(
      setupProfileSchema.safeParse({ description: '', website: '' }).success,
    ).toBe(false);
    expect(
      setupProfileSchema.safeParse({
        description: 'We run nurseries',
        website: '',
      }).success,
    ).toBe(true);
    expect(
      setupProfileSchema.safeParse({
        description: 'x',
        website: 'https://example.org',
      }).success,
    ).toBe(true);
    expect(
      setupProfileSchema.safeParse({ description: 'x', website: 'example.org' })
        .success,
    ).toBe(false);
  });
});

describe('setupContactSchema', () => {
  const base = {
    region: 'UAE',
    city: 'Dubai',
    address: '',
    contactEmail: '',
    contactPhone: '',
    registrationNumber: '',
  };

  it('needs an email or a phone and reports it on contactEmail', () => {
    const result = setupContactSchema.safeParse(base);
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues[0]?.path).toEqual(['contactEmail']);
    expect(
      setupContactSchema.safeParse({
        ...base,
        contactPhone: '+971 50 000 0000',
      }).success,
    ).toBe(true);
    expect(
      setupContactSchema.safeParse({ ...base, contactEmail: 'hello@org.ae' })
        .success,
    ).toBe(true);
  });

  it('rejects a malformed email even when a phone is present', () => {
    expect(
      setupContactSchema.safeParse({
        ...base,
        contactPhone: '123',
        contactEmail: 'nope',
      }).success,
    ).toBe(false);
  });
});

describe('inviteMemberSchema / orgSettingsSchema / hexColor', () => {
  it('defaults the role to MEMBER', () => {
    const parsed = inviteMemberSchema.parse({ email: 'a@b.co' });
    expect(parsed.role).toBe('MEMBER');
  });

  it('validates hex colours in 3 or 6 digits', () => {
    expect(hexColor.safeParse('#14b8a6').success).toBe(true);
    expect(hexColor.safeParse('#FFF').success).toBe(true);
    expect(hexColor.safeParse('14b8a6').success).toBe(false);
    expect(hexColor.safeParse('#12345').success).toBe(false);
  });

  it('requires a name and valid colours for settings', () => {
    const ok = orgSettingsSchema.safeParse({
      name: 'Bright Start',
      description: '',
      website: '',
      primaryColor: '#14b8a6',
      secondaryColor: '#0d9488',
      accentColor: '#f59e0b',
    });
    expect(ok.success).toBe(true);
    expect(orgSettingsSchema.safeParse({ ...ok.data, name: 'B' }).success).toBe(
      false,
    );
  });
});

describe('compact', () => {
  it('drops empty strings and undefined but keeps nulls and falsy numbers', () => {
    expect(compact({ a: '', b: undefined, c: null, d: 0, e: 'x' })).toEqual({
      c: null,
      d: 0,
      e: 'x',
    });
  });
});
