import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { requestPasswordReset } from '../../lib/auth';
import styles from '../page.module.css';

export const dynamic = 'force-dynamic';

interface ForgotPasswordPageProps {
  searchParams: Promise<{ sent?: string; error?: string }>;
}

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
  const params = await searchParams;

  async function requestReset(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    if (!email) {
      redirect('/forgot-password?error=missing');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await requestPasswordReset(email, forwardedFor);
    redirect(result === 'success' ? '/forgot-password?sent=1' : `/forgot-password?error=${result}`);
  }

  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>one last note</p>
      <h1 className={styles.title}>Reset your password</h1>
      <p className={styles.lede}>
        Enter your account email. If the account is verified, we will send a reset link.
      </p>

      {params.sent ? (
        <p className={styles.notice} role="status">
          If the account can reset its password, a link is on its way. It expires in 30 minutes.
        </p>
      ) : null}
      {params.error ? (
        <p className={styles.error} role="alert">
          {params.error === 'rate_limited'
            ? 'Too many attempts. Try again shortly.'
            : 'We could not request a reset. Try again.'}
        </p>
      ) : null}

      <section className={styles.card} aria-labelledby="reset-request-heading">
        <header className={styles.cardHeader}>
          <h2 className={styles.cardTitle} id="reset-request-heading">
            Account email
          </h2>
        </header>
        <form className={styles.authForm} action={requestReset}>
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
            Send reset link
          </button>
        </form>
      </section>

      <p className={styles.footer}>
        <a href="/login">Back to sign in</a>
      </p>
    </main>
  );
}
