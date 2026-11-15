import { loadWebConfig } from '@oln/config';
import { SESSION_COOKIE_NAME } from '@oln/domain';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { loginWithPassword, requestMagicLink } from '../../lib/auth';
import { sessionCookieOptions } from '../../lib/session';
import styles from '../page.module.css';

export const dynamic = 'force-dynamic';

interface LoginPageProps {
  searchParams: Promise<{ sent?: string; error?: string; verified?: string; reset?: string }>;
}

function errorMessage(error: string | undefined): string | null {
  if (!error) {
    return null;
  }

  const messages: Record<string, string> = {
    rate_limited: 'Too many sign-in attempts. Try again shortly.',
    unverified: 'Verify your email before signing in.',
    invalid: 'Invalid email or password.',
    missing: 'Enter your email and password.',
    google: 'That Google sign-in did not work. Try again.',
  };
  return messages[error] ?? 'That sign-in did not work. Try again.';
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const googleEnabled = Boolean(loadWebConfig().GOOGLE_CLIENT_ID);
  const error = errorMessage(params.error);

  async function sendMagicLink(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    if (!email) {
      redirect('/login?error=missing');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await requestMagicLink(email, forwardedFor);
    redirect(result === 'sent' ? '/login?sent=1' : `/login?error=${result}`);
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

  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>one last note</p>
      <h1 className={styles.title}>Welcome back</h1>
      <p className={styles.lede}>Sign in to return to your notes and Knowledge Bases.</p>

      {params.sent ? (
        <p className={styles.notice} role="status">
          If that address can sign in, a link is on its way. It expires in 15 minutes and works
          once.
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

      <section className={styles.card} aria-labelledby="password-heading">
        <header className={styles.cardHeader}>
          <h2 className={styles.cardTitle} id="password-heading">
            Password
          </h2>
        </header>
        <form className={styles.authForm} action={signInWithPassword}>
          <label className={styles.field}>
            <span>Email</span>
            <input
              className={styles.input}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </label>
          <label className={styles.field}>
            <span>Password</span>
            <input
              className={styles.input}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className={styles.button} type="submit">
            Sign in
          </button>
        </form>
      </section>

      <p className={styles.footer}>
        <a href="/forgot-password">Forgot password?</a> · <a href="/register">Create an account</a>
      </p>

      <section className={styles.card} aria-labelledby="email-heading">
        <header className={styles.cardHeader}>
          <h2 className={styles.cardTitle} id="email-heading">
            Email link
          </h2>
        </header>
        <form className={styles.authForm} action={sendMagicLink}>
          <label className={styles.field}>
            <span>Email</span>
            <input
              className={styles.input}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </label>
          <button className={styles.button} type="submit">
            Send sign-in link
          </button>
        </form>
      </section>

      {googleEnabled ? (
        <section className={styles.card} aria-labelledby="google-heading">
          <header className={styles.cardHeader}>
            <h2 className={styles.cardTitle} id="google-heading">
              Google
            </h2>
          </header>
          <form className={styles.authForm} action="/auth/google/start" method="get">
            <button className={styles.button} type="submit">
              Continue with Google
            </button>
          </form>
        </section>
      ) : null}

      <p className={styles.footer}>
        <a href="/">Back home</a>
      </p>
    </main>
  );
}
