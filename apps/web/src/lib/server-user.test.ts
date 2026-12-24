import { describe, expect, it } from 'vitest';
import { isExpired } from './server-user';

function jwtWith(payload: Record<string, unknown>): string {
  const b64 = (o: object) =>
    Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.sig`;
}

describe('isExpired', () => {
  it('is false for a token whose exp is in the future', () => {
    expect(
      isExpired(jwtWith({ exp: Math.floor(Date.now() / 1000) + 60 })),
    ).toBe(false);
  });

  it('is true for a token whose exp has passed', () => {
    expect(
      isExpired(jwtWith({ exp: Math.floor(Date.now() / 1000) - 60 })),
    ).toBe(true);
  });

  it('treats a token without exp as not expired, and garbage as expired', () => {
    expect(isExpired(jwtWith({ sub: 'u1' }))).toBe(false);
    expect(isExpired('not-a-jwt')).toBe(true);
    expect(isExpired('')).toBe(true);
  });
});
