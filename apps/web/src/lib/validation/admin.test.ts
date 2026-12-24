import { describe, expect, it } from 'vitest';
import { createOrganizationSchema, onboardNurserySchema } from './admin';

describe('createOrganizationSchema', () => {
  it('needs a name, a kind and a valid admin email', () => {
    const ok = createOrganizationSchema.safeParse({
      name: 'Sunrise Therapy Centre',
      kind: 'CLINIC_GROUP',
      adminEmail: 'admin@sunrise.ae',
      adminName: '',
      description: '',
    });
    expect(ok.success).toBe(true);
    expect(
      createOrganizationSchema.safeParse({ ...ok.data, adminEmail: 'nope' })
        .success,
    ).toBe(false);
    expect(
      createOrganizationSchema.safeParse({ ...ok.data, kind: 'PLATFORM' })
        .success,
    ).toBe(false);
  });
});

describe('onboardNurserySchema', () => {
  it('only allows nursery/school types with education authorities', () => {
    const base = {
      name: 'Little Acorns',
      type: 'NURSERY',
      adminEmail: 'head@acorns.ae',
      licenseAuthority: 'KHDA',
      emirate: 'DUBAI',
      licenseNo: '',
    };
    expect(onboardNurserySchema.safeParse(base).success).toBe(true);
    expect(
      onboardNurserySchema.safeParse({ ...base, type: 'CLINIC' }).success,
    ).toBe(false);
    expect(
      onboardNurserySchema.safeParse({ ...base, licenseAuthority: 'DHA' })
        .success,
    ).toBe(false);
  });
});
