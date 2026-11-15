import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { registerPassword, requestPasswordVerification } from '../../lib/auth';
import styles from '../page.module.css';

export const dynamic = 'force-dynamic';

interface RegisterPageProps {
  searchParams: Promise<{ sent?: string; resent?: string; error?: string }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;

  async function register(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    const confirmation = String(formData.get('confirmation') ?? '');
    if (!email || !password) {
      redirect('/register?error=missing');
    }
    if (password !== confirmation) {
      redirect('/register?error=mismatch');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await registerPassword(email, password, forwardedFor);
    redirect(result === 'success' ? '/register?sent=1' : `/register?error=${result}`);
  }

  async function resend(formData: FormData) {
    'use server';

    const email = String(formData.get('email') ?? '').trim();
    if (!email) {
      redirect('/register?error=missing');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await requestPasswordVerification(email, forwardedFor);
    redirect(result === 'success' ? '/register?sent=1&resent=1' : `/register?error=${result}`);
  }

  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>one last note</p>
      <h1 className={styles.title}>Create your account</h1>
      <p className={styles.lede}>
        Use at least 12 characters for your password. We will email you a verification link.
      </p>

      {params.sent ? (
        <p className={styles.notice} role="status">
          If this is a new address, a verification link is on its way. It expires in 24 hours.
        </p>
      ) : null}
      {params.resent ? (
        <p className={styles.notice} role="status">
          If the account still needs verification, a new link is on its way.
        </p>
      ) : null}
      {params.error ? (
        <p className={styles.error} role="alert">
          {params.error === 'mismatch'
            ? 'The passwords do not match.'
            : params.error === 'rate_limited'
              ? 'Too many attempts. Try again shortly.'
              : 'We could not create the account. Check the details and try again.'}
        </p>
      ) : null}

      <section className={styles.card} aria-labelledby="register-heading">
        <header className={styles.cardHeader}>
          <h2 className={styles.cardTitle} id="register-heading">
            Account details
          </h2>
        </header>
        <form className={styles.authForm} action={register}>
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
              autoComplete="new-password"
              minLength={12}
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
              minLength={12}
              maxLength={128}
              required
            />
          </label>
          <button className={styles.button} type="submit">
            Create account
          </button>
        </form>
      </section>

      <section className={styles.card} aria-labelledby="resend-heading">
        <header className={styles.cardHeader}>
          <h2 className={styles.cardTitle} id="resend-heading">
            Need another verification link?
          </h2>
        </header>
        <form className={styles.authForm} action={resend}>
          <label className={styles.field}>
            <span>Email</span>
            <input className={styles.input} name="email" type="email" required />
          </label>
          <button className={styles.button} type="submit">
            Resend verification
          </button>
        </form>
      </section>

      <p className={styles.footer}>
        Already have an account? <a href="/login">Sign in</a>
      </p>
    </main>
  );
}
