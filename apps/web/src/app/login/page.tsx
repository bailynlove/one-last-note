import { loadWebConfig } from '@oln/config';
import { SESSION_COOKIE_NAME } from '@oln/domain';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthShell } from '../../components/AuthShell';
import {
  loginWithPassword,
  registerPassword,
  requestMagicLink,
  requestPasswordReset,
} from '../../lib/auth';
import { sessionCookieOptions } from '../../lib/session';
import styles from '../page.module.css';
import { AuthCard, type AuthMode } from './AuthCard';

export const dynamic = 'force-dynamic';

interface LoginPageProps {
  searchParams: Promise<{
    mode?: string;
    sent?: string;
    error?: string;
    verified?: string;
    reset?: string;
    resetSent?: string;
    registered?: string;
  }>;
}

function errorMessage(error: string | undefined): string | null {
  if (!error) {
    return null;
  }

  const messages: Record<string, string> = {
    rate_limited: 'Too many attempts. Try again shortly.',
    unverified: 'Verify your email before signing in.',
    invalid: 'Invalid email or password.',
    missing: 'Fill in all required fields.',
    mismatch: 'The passwords do not match.',
    google: 'That Google sign-in did not work. Try again.',
  };
  return messages[error] ?? 'That request did not work. Try again.';
}

function parseMode(mode: string | undefined): AuthMode {
  if (mode === 'forgot' || mode === 'register' || mode === 'email-link') {
    return mode;
  }
  return 'password';
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const googleEnabled = Boolean(loadWebConfig().GOOGLE_CLIENT_ID);
  const error = errorMessage(params.error);
  const initialMode = parseMode(params.mode);

  async function sendMagicLink(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    if (!email) {
      redirect('/login?mode=email-link&error=missing');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await requestMagicLink(email, forwardedFor);
    redirect(
      result === 'sent'
        ? '/login?mode=email-link&sent=1'
        : `/login?mode=email-link&error=${result}`,
    );
  }

  async function signInWithPassword(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    if (!email || !password) {
      redirect('/login?error=missing');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await loginWithPassword(email, password, forwardedFor);
    if (result.status !== 'success') {
      redirect(`/login?error=${result.status}`);
    }

    (await cookies()).set(
      SESSION_COOKIE_NAME,
      result.session.token,
      sessionCookieOptions(result.session.expiresAt),
    );
    redirect('/');
  }

  async function registerAccount(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    const confirmation = String(formData.get('confirmation') ?? '');
    if (!email || !password) {
      redirect('/login?mode=register&error=missing');
    }
    if (password !== confirmation) {
      redirect('/login?mode=register&error=mismatch');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await registerPassword(email, password, forwardedFor);
    redirect(
      result === 'success'
        ? '/login?mode=register&registered=1'
        : `/login?mode=register&error=${result}`,
    );
  }

  async function requestReset(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    if (!email) {
      redirect('/login?mode=forgot&error=missing');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await requestPasswordReset(email, forwardedFor);
    redirect(
      result === 'success'
        ? '/login?mode=forgot&resetSent=1'
        : `/login?mode=forgot&error=${result}`,
    );
  }

  return (
    <AuthShell>
      {params.sent ? (
        <p className={styles.notice} role="status">
          If that address can sign in, a link is on its way. It expires in 15 minutes and works
          once.
        </p>
      ) : null}
      {params.resetSent ? (
        <p className={styles.notice} role="status">
          If the account can reset its password, a reset link is on its way. It expires in 30
          minutes.
        </p>
      ) : null}
      {params.registered ? (
        <p className={styles.notice} role="status">
          If this is a new address, a verification link is on its way. It expires in 24 hours.
        </p>
      ) : null}
      {params.verified ? (
        <p className={styles.notice} role="status">
          Your email is verified. You can now sign in.
        </p>
      ) : null}
      {params.reset ? (
        <p className={styles.notice} role="status">
          Your password has been reset. Sign in with the new password.
        </p>
      ) : null}
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}

      <AuthCard
        initialMode={initialMode}
        googleEnabled={googleEnabled}
        signInWithPassword={signInWithPassword}
        sendMagicLink={sendMagicLink}
        registerAccount={registerAccount}
        requestReset={requestReset}
      />
    </AuthShell>
  );
}
