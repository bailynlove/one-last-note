import { displayNameFromEmail, normalizeEmail, type User } from '@oln/domain';
import {
  type AuthLogger,
  type AuthRequestContext,
  type AuthSession,
  type AuthThrottle,
  AuthThrottleError,
  createToken,
  hashToken,
} from './auth';
import { AppError } from './errors';
import { hashPassword, verifyPassword } from './password';

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;
export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;
export const PASSWORD_ACTION_THROTTLE_LIMIT = 5;

export type PasswordTokenPurpose = 'verify' | 'reset';

export interface PasswordAccount {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt?: Date;
  passwordHash: string | null;
  verifiedAt: Date | null;
}

export interface PasswordAuthStore {
  findAccountByEmail(email: string): Promise<PasswordAccount | null>;
  createUnverifiedAccount(input: {
    email: string;
    displayName: string;
    passwordHash: string;
    now: Date;
  }): Promise<PasswordAccount | null>;
  replacePassword(userId: string, passwordHash: string, now: Date): Promise<void>;
  markEmailVerified(userId: string, now: Date): Promise<void>;
  createToken(input: {
    userId: string;
    purpose: PasswordTokenPurpose;
    tokenHash: string;
    expiresAt: Date;
    now: Date;
  }): Promise<void>;
  consumeToken(input: {
    tokenHash: string;
    purpose: PasswordTokenPurpose;
    now: Date;
  }): Promise<string | null>;
  revokeSessions(userId: string, now: Date): Promise<void>;
}

export interface PasswordEmailSender {
  sendPasswordVerification(input: { to: string; url: string }): Promise<void>;
  sendPasswordReset(input: { to: string; url: string }): Promise<void>;
}

export type PasswordThrottle = Pick<AuthThrottle, 'consume'>;

export interface PasswordSessionIssuer {
  createSessionForUser(user: User, context: AuthRequestContext): Promise<AuthSession>;
}

export interface PasswordAuthServiceOptions {
  store: PasswordAuthStore;
  email: PasswordEmailSender;
  throttle: PasswordThrottle;
  sessions: PasswordSessionIssuer;
  webAppUrl: string;
  now?: () => Date;
  logger?: AuthLogger;
}

function userFromAccount(account: PasswordAccount): User {
  return {
    id: account.id,
    email: account.email,
    displayName: account.displayName,
    avatarUrl: account.avatarUrl,
    createdAt: account.createdAt.toISOString(),
  };
}

function validatePassword(password: string): void {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    throw new AppError(
      `Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`,
      { status: 400, title: 'Invalid password' },
    );
  }
}

export class PasswordAuthService {
  private readonly now: () => Date;

  constructor(private readonly options: PasswordAuthServiceOptions) {
    this.now = options.now ?? (() => new Date());
  }

  async register(input: { email: string; password: string; ip: string }): Promise<void> {
    await this.allowAttempt(`password-register:ip:${input.ip}`);
    validatePassword(input.password);

    const email = normalizeEmail(input.email);
    const now = this.now();
    const passwordHash = await hashPassword(input.password);
    let account = await this.options.store.findAccountByEmail(email);

    if (account) {
      return;
    }

    account = await this.options.store.createUnverifiedAccount({
      email,
      displayName: displayNameFromEmail(email),
      passwordHash,
      now,
    });
    if (!account) {
      return;
    }

    const token = createToken();
    await this.options.store.createToken({
      userId: account.id,
      purpose: 'verify',
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS),
      now,
    });

    const url = new URL('/auth/password/verify', this.options.webAppUrl);
    url.searchParams.set('token', token);
    await this.send(() =>
      this.options.email.sendPasswordVerification({ to: email, url: url.toString() }),
    );
  }

  async resendVerification(input: { email: string; ip: string }): Promise<void> {
    await this.allowAttempt(`password-verify:ip:${input.ip}`);
    const account = await this.options.store.findAccountByEmail(normalizeEmail(input.email));
    if (!account?.passwordHash || account.verifiedAt) {
      return;
    }

    const token = createToken();
    const now = this.now();
    await this.options.store.createToken({
      userId: account.id,
      purpose: 'verify',
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS),
      now,
    });

    const url = new URL('/auth/password/verify', this.options.webAppUrl);
    url.searchParams.set('token', token);
    await this.send(() =>
      this.options.email.sendPasswordVerification({ to: account.email, url: url.toString() }),
    );
  }

  async verifyEmail(input: { token: string; ip: string }): Promise<void> {
    await this.allowAttempt(`password-verify-token:ip:${input.ip}`);
    const now = this.now();
    const userId = await this.options.store.consumeToken({
      tokenHash: hashToken(input.token),
      purpose: 'verify',
      now,
    });

    if (!userId) {
      throw this.invalidLink();
    }

    await this.options.store.markEmailVerified(userId, now);
  }

  async login(input: {
    email: string;
    password: string;
    ip: string;
    userAgent?: string | null;
  }): Promise<AuthSession> {
    await this.allowAttempt(`password-login:ip:${input.ip}`);
    const email = normalizeEmail(input.email);
    await this.allowAttempt(`password-login:email:${email}`);

    const account = await this.options.store.findAccountByEmail(email);
    if (!account?.passwordHash) {
      await hashPassword(input.password);
      throw this.invalidCredentials();
    }

    if (!(await verifyPassword(input.password, account.passwordHash))) {
      throw this.invalidCredentials();
    }

    if (!account.verifiedAt) {
      throw new AppError('Verify your email before signing in.', {
        status: 403,
        title: 'Email not verified',
      });
    }

    return this.options.sessions.createSessionForUser(userFromAccount(account), {
      ip: input.ip,
      userAgent: input.userAgent,
    });
  }

  async requestPasswordReset(input: { email: string; ip: string }): Promise<void> {
    await this.allowAttempt(`password-reset:ip:${input.ip}`);
    const account = await this.options.store.findAccountByEmail(normalizeEmail(input.email));
    if (!account?.verifiedAt) {
      return;
    }

    const token = createToken();
    const now = this.now();
    await this.options.store.createToken({
      userId: account.id,
      purpose: 'reset',
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
      now,
    });

    const url = new URL('/auth/password/reset', this.options.webAppUrl);
    url.searchParams.set('token', token);
    await this.send(() =>
      this.options.email.sendPasswordReset({ to: account.email, url: url.toString() }),
    );
  }

  async resetPassword(input: { token: string; password: string; ip: string }): Promise<void> {
    await this.allowAttempt(`password-reset-token:ip:${input.ip}`);
    validatePassword(input.password);
    const now = this.now();
    const userId = await this.options.store.consumeToken({
      tokenHash: hashToken(input.token),
      purpose: 'reset',
      now,
    });

    if (!userId) {
      throw this.invalidLink();
    }

    const passwordHash = await hashPassword(input.password);
    await this.options.store.replacePassword(userId, passwordHash, now);
    await this.options.store.markEmailVerified(userId, now);
    await this.options.store.revokeSessions(userId, now);
  }

  private async send(send: () => Promise<void>): Promise<void> {
    try {
      await send();
    } catch (error) {
      this.options.logger?.error({ err: error }, 'password email delivery failed');
    }
  }

  private invalidCredentials(): AppError {
    return new AppError('Invalid email or password.', {
      status: 401,
      title: 'Sign-in failed',
    });
  }

  private invalidLink(): AppError {
    return new AppError('This link is invalid or has expired.', {
      status: 400,
      title: 'Invalid link',
    });
  }

  private async allowAttempt(key: string): Promise<void> {
    const result = await this.options.throttle.consume(key);
    if (!result.allowed) {
      throw new AuthThrottleError(result.retryAfterSeconds);
    }
  }
}
