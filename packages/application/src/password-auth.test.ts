import { normalizeEmail, type User } from '@oln/domain';
import { describe, expect, it } from 'vitest';
import { AppError } from './errors';
import {
  type PasswordAccount,
  PasswordAuthService,
  type PasswordAuthStore,
  type PasswordEmailSender,
  type PasswordSessionIssuer,
  type PasswordThrottle,
  type PasswordTokenPurpose,
} from './password-auth';

interface StoredAccount extends PasswordAccount {
  verifiedAt: Date | null;
}

function createHarness(options: { now?: () => Date } = {}) {
  let now = options.now ?? (() => new Date('2026-11-04T12:00:00.000Z'));
  const accounts = new Map<string, StoredAccount>();
  const tokens = new Map<
    string,
    { userId: string; purpose: PasswordTokenPurpose; expiresAt: Date; consumedAt: Date | null }
  >();
  const sessions = new Map<string, string>();
  const emails: { kind: 'verify' | 'reset'; to: string; url: string }[] = [];
  const attempts = new Map<string, number>();
  let userId = 0;

  const store: PasswordAuthStore = {
    async findAccountByEmail(email) {
      return accounts.get(normalizeEmail(email)) ?? null;
    },
    async createUnverifiedAccount(input) {
      const email = normalizeEmail(input.email);
      if (accounts.has(email)) {
        return null;
      }

      const account: StoredAccount = {
        id: `user-${++userId}`,
        email,
        displayName: input.displayName,
        avatarUrl: null,
        createdAt: new Date('2026-11-04T12:00:00.000Z'),
        passwordHash: input.passwordHash,
        verifiedAt: null,
      };
      accounts.set(email, account);
      return account;
    },
    async replacePassword(userId, passwordHash, time) {
      const account = [...accounts.values()].find((item) => item.id === userId);
      if (!account) {
        throw new Error('missing account');
      }
      account.passwordHash = passwordHash;
      account.updatedAt = time;
    },
    async markEmailVerified(userId, time) {
      const account = [...accounts.values()].find((item) => item.id === userId);
      if (account) {
        account.verifiedAt = time;
        account.updatedAt = time;
      }
    },
    async createToken(input) {
      for (const [hash, token] of tokens) {
        if (token.userId === input.userId && token.purpose === input.purpose) {
          tokens.delete(hash);
        }
      }
      tokens.set(input.tokenHash, {
        userId: input.userId,
        purpose: input.purpose,
        expiresAt: input.expiresAt,
        consumedAt: null,
      });
    },
    async consumeToken(input) {
      const token = tokens.get(input.tokenHash);
      if (
        !token ||
        token.purpose !== input.purpose ||
        token.consumedAt ||
        token.expiresAt <= input.now
      ) {
        return null;
      }
      token.consumedAt = input.now;
      return token.userId;
    },
    async revokeSessions() {
      sessions.clear();
    },
  };

  const email: PasswordEmailSender = {
    async sendPasswordVerification(message) {
      emails.push({ kind: 'verify', ...message });
    },
    async sendPasswordReset(message) {
      emails.push({ kind: 'reset', ...message });
    },
  };

  const throttle: PasswordThrottle = {
    async consume(key) {
      const count = (attempts.get(key) ?? 0) + 1;
      attempts.set(key, count);
      return { allowed: count <= 5, retryAfterSeconds: count <= 5 ? 0 : 900 };
    },
  };

  const sessionIssuer: PasswordSessionIssuer = {
    async createSessionForUser(user: User) {
      const token = `session-${user.id}`;
      sessions.set(token, user.id);
      return { token, expiresAt: '2026-12-04T12:00:00.000Z', user };
    },
  };

  const service = new PasswordAuthService({
    store,
    email,
    throttle,
    sessions: sessionIssuer,
    webAppUrl: 'http://localhost:3000',
    now: () => now(),
  });

  return {
    service,
    accounts,
    emails,
    sessions,
    setNow(value: string) {
      now = () => new Date(value);
    },
  };
}

function tokenFrom(email: { url: string }): string {
  const token = new URL(email.url).searchParams.get('token');
  if (!token) {
    throw new Error('email has no token');
  }
  return token;
}

describe('PasswordAuthService', () => {
  it('registers an unverified account and sends a single verification link', async () => {
    const harness = createHarness();
    await harness.service.register({
      email: ' Person@Example.com ',
      password: 'correct horse battery',
      ip: '1.1.1.1',
    });

    const account = harness.accounts.get('person@example.com');
    expect(account?.verifiedAt).toBeNull();
    expect(account?.passwordHash).not.toContain('correct horse battery');
    expect(harness.emails).toHaveLength(1);
    expect(harness.emails[0]?.kind).toBe('verify');

    await harness.service.register({
      email: 'person@example.com',
      password: 'another long password',
      ip: '1.1.1.1',
    });
    expect(harness.emails).toHaveLength(1);
  });

  it('accepts 9-character passwords and rejects 8 characters for register and reset', async () => {
    const harness = createHarness();
    await expect(
      harness.service.register({
        email: 'short@example.com',
        password: 'abcdefgh',
        ip: '1.1.1.1',
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: 'Password must be between 9 and 128 characters.',
    });
    expect(harness.accounts.has('short@example.com')).toBe(false);

    await harness.service.register({
      email: 'short@example.com',
      password: 'abcdefghi',
      ip: '1.1.1.1',
    });
    expect(harness.accounts.has('short@example.com')).toBe(true);
    await harness.service.verifyEmail({
      token: tokenFrom(harness.emails[0] as { url: string }),
      ip: '1.1.1.1',
    });

    await harness.service.requestPasswordReset({ email: 'short@example.com', ip: '2.2.2.2' });
    const reset = harness.emails.find((email) => email.kind === 'reset');
    const token = tokenFrom(reset as { url: string });

    await expect(
      harness.service.resetPassword({ token, password: 'abcdefgh', ip: '2.2.2.2' }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      harness.service.resetPassword({ token, password: 'abcdefghi', ip: '2.2.2.2' }),
    ).resolves.toBeUndefined();
  });

  it('verifies an email once and rejects expired tokens', async () => {
    const harness = createHarness();
    await harness.service.register({
      email: 'person@example.com',
      password: 'correct horse battery',
      ip: '1.1.1.1',
    });
    const token = tokenFrom(harness.emails[0] as { url: string });

    await harness.service.verifyEmail({ token, ip: '1.1.1.1' });
    expect(harness.accounts.get('person@example.com')?.verifiedAt).toBeInstanceOf(Date);
    await expect(harness.service.verifyEmail({ token, ip: '1.1.1.1' })).rejects.toMatchObject({
      status: 400,
    });

    const expiring = createHarness();
    await expiring.service.register({
      email: 'other@example.com',
      password: 'correct horse battery',
      ip: '1.1.1.1',
    });
    const expired = tokenFrom(expiring.emails[0] as { url: string });
    expiring.setNow('2026-11-06T12:00:00.000Z');
    await expect(
      expiring.service.verifyEmail({ token: expired, ip: '1.1.1.1' }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('signs in with the same session flow only after verification', async () => {
    const harness = createHarness();
    await harness.service.register({
      email: 'person@example.com',
      password: 'correct horse battery',
      ip: '1.1.1.1',
    });

    await expect(
      harness.service.login({
        email: 'person@example.com',
        password: 'correct horse battery',
        ip: '1.1.1.1',
      }),
    ).rejects.toMatchObject({ status: 403 });

    await harness.service.verifyEmail({
      token: tokenFrom(harness.emails[0] as { url: string }),
      ip: '1.1.1.1',
    });

    const session = await harness.service.login({
      email: 'person@example.com',
      password: 'correct horse battery',
      ip: '1.1.1.1',
    });
    expect(session.user.email).toBe('person@example.com');
    expect(harness.sessions.get(session.token)).toBe(session.user.id);

    await expect(
      harness.service.login({
        email: 'person@example.com',
        password: 'wrong password',
        ip: '1.1.1.1',
      }),
    ).rejects.toMatchObject({ status: 401, message: 'Invalid email or password.' });
  });

  it('resets a password with a single-use token and revokes sessions', async () => {
    const harness = createHarness();
    await harness.service.register({
      email: 'person@example.com',
      password: 'correct horse battery',
      ip: '1.1.1.1',
    });
    await harness.service.verifyEmail({
      token: tokenFrom(harness.emails[0] as { url: string }),
      ip: '1.1.1.1',
    });

    await harness.service.requestPasswordReset({ email: 'person@example.com', ip: '2.2.2.2' });
    const reset = harness.emails.find((email) => email.kind === 'reset');
    expect(reset).toBeTruthy();
    const token = tokenFrom(reset as { url: string });

    await harness.service.resetPassword({
      token,
      password: 'a brand new password',
      ip: '2.2.2.2',
    });
    expect(harness.sessions.size).toBe(0);
    await expect(
      harness.service.login({
        email: 'person@example.com',
        password: 'correct horse battery',
        ip: '3.3.3.3',
      }),
    ).rejects.toMatchObject({ status: 401 });
    await expect(
      harness.service.login({
        email: 'person@example.com',
        password: 'a brand new password',
        ip: '3.3.3.3',
      }),
    ).resolves.toMatchObject({ user: { email: 'person@example.com' } });

    await expect(
      harness.service.resetPassword({
        token,
        password: 'another brand new password',
        ip: '2.2.2.2',
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('does not reveal whether an account exists and throttles repeated logins', async () => {
    const harness = createHarness();
    for (let index = 0; index < 5; index += 1) {
      await expect(
        harness.service.login({
          email: `missing${index}@example.com`,
          password: 'wrong password',
          ip: '4.4.4.4',
        }),
      ).rejects.toMatchObject({ status: 401 });
    }

    await expect(
      harness.service.login({
        email: 'missing6@example.com',
        password: 'wrong password',
        ip: '4.4.4.4',
      }),
    ).rejects.toMatchObject({ status: 429 });
  });
});
