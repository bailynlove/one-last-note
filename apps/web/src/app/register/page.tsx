import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthShell } from '../../components/AuthShell';
import { registerPassword, requestPasswordVerification } from '../../lib/auth';
import styles from '../page.module.css';
import { RegisterCard } from './RegisterCard';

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
    <AuthShell>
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

      <RegisterCard initialResend={Boolean(params.resent)} register={register} resend={resend} />
    </AuthShell>
  );
}
