import { randomInt } from 'node:crypto';
import { AuthService, PasswordAuthService } from '@oln/application';
import { createAuthStore, createAuthThrottle, createPasswordAuthStore } from '@oln/infrastructure';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  startTestApi,
  startTestStack,
  type TestStack,
  testReadiness,
  uniqueName,
} from './fixtures';

let stack: TestStack;
let app: FastifyInstance;
const verificationEmails: { to: string; url: string }[] = [];
const resetEmails: { to: string; url: string }[] = [];
const ip = `10.${randomInt(1, 255)}.${randomInt(1, 255)}.1`;

beforeAll(async () => {
  stack = await startTestStack();
  const auth = new AuthService({
    store: createAuthStore(stack.database),
    email: { async sendMagicLink() {} },
    throttle: createAuthThrottle(stack.redis),
    webAppUrl: 'http://localhost:3000',
  });
  const passwordAuth = new PasswordAuthService({
    store: createPasswordAuthStore(stack.database),
    email: {
      async sendPasswordVerification(message) {
        verificationEmails.push(message);
      },
      async sendPasswordReset(message) {
        resetEmails.push(message);
      },
    },
    throttle: createAuthThrottle(stack.redis),
    sessions: auth,
    webAppUrl: 'http://localhost:3000',
  });

  app = startTestApi(testReadiness(stack), { auth, passwordAuth, trustProxy: 1 });
});

afterAll(async () => {
  await app.close();
  await stack.close();
});

function post(url: string, payload: object) {
  return app.inject({
    method: 'POST',
    url,
    payload,
    headers: { 'x-forwarded-for': ip },
  });
}

function tokenFrom(url: string): string {
  const token = new URL(url).searchParams.get('token');
  if (!token) {
    throw new Error('password action email has no token');
  }
  return token;
}

it('registers, verifies, signs in, and resets a password with real storage', async () => {
  const email = `${uniqueName('password-person')}@example.com`;
  const password = 'original correct horse battery staple';
  const replacement = 'replacement correct horse battery staple';

  const registered = await post('/auth/password/register', { email, password });
  expect(registered.statusCode).toBe(202);
  expect(verificationEmails.at(-1)?.to).toBe(email);

  const unverified = await post('/auth/password/login', { email, password });
  expect(unverified.statusCode).toBe(403);

  const verified = await post('/auth/password/verify', {
    token: tokenFrom(verificationEmails.at(-1)?.url ?? ''),
  });
  expect(verified.statusCode).toBe(200);

  const replayed = await post('/auth/password/verify', {
    token: tokenFrom(verificationEmails.at(-1)?.url ?? ''),
  });
  expect(replayed.statusCode).toBe(400);

  const login = await post('/auth/password/login', { email, password });
  expect(login.statusCode).toBe(200);
  const session = login.json() as { token: string; user: { email: string } };
  expect(session.user.email).toBe(email);
  expect(session.token).toBeTruthy();

  const me = await app.inject({
    method: 'GET',
    url: '/auth/me',
    headers: { authorization: `Bearer ${session.token}` },
  });
  expect(me.statusCode).toBe(200);

  const resetRequested = await post('/auth/password/reset/request', { email });
  expect(resetRequested.statusCode).toBe(202);
  expect(resetEmails.at(-1)?.to).toBe(email);

  const reset = await post('/auth/password/reset', {
    token: tokenFrom(resetEmails.at(-1)?.url ?? ''),
    password: replacement,
  });
  expect(reset.statusCode).toBe(204);

  const oldSession = await app.inject({
    method: 'GET',
    url: '/auth/me',
    headers: { authorization: `Bearer ${session.token}` },
  });
  expect(oldSession.statusCode).toBe(401);
  expect((await post('/auth/password/login', { email, password })).statusCode).toBe(401);
  expect((await post('/auth/password/login', { email, password: replacement })).statusCode).toBe(
    200,
  );
});

it('rejects weak passwords and does not reveal unknown accounts', async () => {
  const email = `${uniqueName('unknown-password-person')}@example.com`;
  const weak = await post('/auth/password/register', { email, password: 'short' });
  expect(weak.statusCode).toBe(400);

  const unknownReset = await post('/auth/password/reset/request', { email });
  expect(unknownReset.statusCode).toBe(202);

  const unknownLogin = await post('/auth/password/login', { email, password: 'not the password' });
  expect(unknownLogin.statusCode).toBe(401);
  expect(unknownLogin.json()).toMatchObject({ detail: 'Invalid email or password.' });
});
