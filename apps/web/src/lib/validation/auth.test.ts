import { describe, expect, it } from 'vitest';
import { forgotPasswordSchema, loginSchema, resetPasswordSchema } from './auth';

describe('loginSchema', () => {
  it('accepts a valid email and any non-empty password', () => {
    expect(
      loginSchema.safeParse({ email: ' a@b.co ', password: 'x' }).success,
    ).toBe(true);
  });

  it('rejects a malformed email', () => {
    const result = loginSchema.safeParse({ email: 'nope', password: 'x' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['email']);
    }
  });

  it('rejects an empty password', () => {
    expect(
      loginSchema.safeParse({ email: 'a@b.co', password: '' }).success,
    ).toBe(false);
  });
});

describe('forgotPasswordSchema', () => {
  it('requires the captcha answer', () => {
    expect(
      forgotPasswordSchema.safeParse({ email: 'a@b.co', captcha: '  ' })
        .success,
    ).toBe(false);
    expect(
      forgotPasswordSchema.safeParse({ email: 'a@b.co', captcha: 'ab12' })
        .success,
    ).toBe(true);
  });
});

describe('resetPasswordSchema', () => {
  it('requires at least 8 characters', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'short',
        confirmPassword: 'short',
      }).success,
    ).toBe(false);
  });

  it('requires the confirmation to match and reports it on confirmPassword', () => {
    const result = resetPasswordSchema.safeParse({
      password: 'longenough',
      confirmPassword: 'different',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['confirmPassword']);
    }
  });

  it('accepts a matching pair', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'longenough',
        confirmPassword: 'longenough',
      }).success,
    ).toBe(true);
  });
});
