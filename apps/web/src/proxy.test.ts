import { describe, expect, it } from 'vitest';
import { isProtectedPath } from './proxy';

describe('isProtectedPath', () => {
  it('protects the resolver and the workspace, admin and invitations prefixes', () => {
    expect(isProtectedPath('/')).toBe(true);
    expect(isProtectedPath('/org')).toBe(true);
    expect(isProtectedPath('/org/bright-start/facilities')).toBe(true);
    expect(isProtectedPath('/admin/organisations')).toBe(true);
    expect(isProtectedPath('/invitations')).toBe(true);
  });

  it('leaves auth pages and unrelated paths public', () => {
    expect(isProtectedPath('/login')).toBe(false);
    expect(isProtectedPath('/accept-invitation')).toBe(false);
    expect(isProtectedPath('/forgot-password')).toBe(false);
    expect(isProtectedPath('/organisations')).toBe(false);
    expect(isProtectedPath('/orgx')).toBe(false);
  });
});
