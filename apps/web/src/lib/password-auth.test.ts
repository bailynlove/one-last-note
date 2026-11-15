import { afterEach, expect, it, vi } from 'vitest';
import { loginWithPassword, registerPassword, resetPassword, verifyPasswordEmail } from './auth';

const session = {
  token: 'session-token',
  expiresAt: '2026-12-04T00:00:00.000Z',
  user: {
    id: 'user-1',
    email: 'person@example.com',
    displayName: 'Person',
    avatarUrl: null,
    createdAt: '2026-11-04T00:00:00.000Z',
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it('signs in with a password and validates the returned session', async () => {
  const fetchMock = vi.fn(async () => Response.json(session));
  vi.stubGlobal('fetch', fetchMock);

  const result = await loginWithPassword('person@example.com', 'a secure password', '1.2.3.4');

  expect(result).toEqual({ status: 'success', session });
  const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
  expect(url.toString()).toBe('http://localhost:4000/auth/password/login');
  expect(JSON.parse(String(init.body))).toEqual({
    email: 'person@example.com',
    password: 'a secure password',
  });
});

it('distinguishes invalid, unverified, and throttled password sign-ins', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  vi.stubGlobal('fetch', fetchMock);

  await expect(loginWithPassword('person@example.com', 'wrong')).resolves.toEqual({
    status: 'invalid',
  });
  await expect(loginWithPassword('person@example.com', 'wrong')).resolves.toEqual({
    status: 'unverified',
  });
  await expect(loginWithPassword('person@example.com', 'wrong')).resolves.toEqual({
    status: 'rate_limited',
  });
});

it('submits registration, verification, and reset requests to the password API', async () => {
  const fetchMock = vi.fn<(url: URL, init?: RequestInit) => Promise<Response>>(
    async () => new Response(null, { status: 202 }),
  );
  vi.stubGlobal('fetch', fetchMock);

  await expect(registerPassword('person@example.com', 'a secure password')).resolves.toBe(
    'success',
  );
  await expect(verifyPasswordEmail('verification-token')).resolves.toBe('success');
  await expect(resetPassword('reset-token', 'a new secure password')).resolves.toBe('success');

  expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
    'http://localhost:4000/auth/password/register',
    'http://localhost:4000/auth/password/verify',
    'http://localhost:4000/auth/password/reset',
  ]);
});

it('fails closed when the password API is unavailable', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Promise.reject(new Error('offline'))),
  );

  await expect(registerPassword('person@example.com', 'a secure password')).resolves.toBe('failed');
  await expect(loginWithPassword('person@example.com', 'a secure password')).resolves.toEqual({
    status: 'failed',
  });
});
