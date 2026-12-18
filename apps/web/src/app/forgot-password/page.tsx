import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthShell } from '../../components/AuthShell';
import { ArrowRightIcon } from '../../components/Icons';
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
    <AuthShell>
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

      <section className={styles.authCard} aria-labelledby="reset-request-heading">
        <div className={styles.authCardIntro}>
          <h1 className={styles.authCardTitle} id="reset-request-heading">
            Reset your password
          </h1>
          <p className={styles.authCardSubtitle}>
            Enter your account email. If the account is verified, we will send a reset link.
          </p>
        </div>

        <form className={styles.authCardForm} action={requestReset}>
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
          <button className={styles.authSubmitBtn} type="submit">
            <span>Send reset link</span>
            <ArrowRightIcon size={16} />
          </button>
        </form>

        <div className={styles.cardPrompt}>
          <span>Remembered your password?</span>
          <Link href="/login" className={styles.inlineLinkBtn}>
            Back to sign in
          </Link>
        </div>
      </section>
    </AuthShell>
  );
}
