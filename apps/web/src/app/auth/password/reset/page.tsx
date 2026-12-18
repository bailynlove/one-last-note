import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandMark } from '../../../../components/Icons';
import { resetPassword } from '../../../../lib/auth';
import styles from '../../../page.module.css';

export const dynamic = 'force-dynamic';

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string; error?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token, error } = await searchParams;
  if (!token) {
    redirect('/forgot-password?error=invalid');
  }

  async function reset(formData: FormData) {
    'use server';

    const actionToken = String(formData.get('token') ?? '');
    const password = String(formData.get('password') ?? '');
    const confirmation = String(formData.get('confirmation') ?? '');
    if (!actionToken) {
      redirect('/forgot-password?error=invalid');
    }
    if (password !== confirmation) {
      redirect(`/auth/password/reset?token=${encodeURIComponent(actionToken)}&error=mismatch`);
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await resetPassword(actionToken, password, forwardedFor);
    redirect(
      result === 'success'
        ? '/login?reset=1'
        : `/auth/password/reset?token=${encodeURIComponent(actionToken)}&error=${result}`,
    );
  }

  return (
    <main className={styles.page}>
      <Link href="/" className={styles.eyebrowLink}>
        <BrandMark size={18} />
        <span>One Last Note</span>
      </Link>
      <h1 className={styles.title}>Choose a new password</h1>
      <p className={styles.lede}>
        Use between 9 and 128 characters. Resetting your password signs out other sessions.
      </p>

      {error ? (
        <p className={styles.error} role="alert">
          {error === 'mismatch'
            ? 'The passwords do not match.'
            : 'This reset link is invalid, expired, or has already been used.'}
        </p>
      ) : null}

      <section className={styles.card} aria-labelledby="new-password-heading">
        <header className={styles.cardHeader}>
          <h2 className={styles.cardTitle} id="new-password-heading">
            New password
          </h2>
        </header>
        <form className={styles.authForm} action={reset}>
          <input type="hidden" name="token" value={token} />
          <label className={styles.field}>
            <span>Password</span>
            <input
              className={styles.input}
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={9}
              maxLength={128}
              required
            />
          </label>
          <label className={styles.field}>
            <span>Confirm password</span>
            <input
              className={styles.input}
              name="confirmation"
              type="password"
              autoComplete="new-password"
              minLength={9}
              maxLength={128}
              required
            />
          </label>
          <button className={styles.button} type="submit">
            Reset password
          </button>
        </form>
      </section>
    </main>
  );
}
