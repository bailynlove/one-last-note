import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandMark } from '../../../../components/Icons';
import { verifyPasswordEmail } from '../../../../lib/auth';
import styles from '../../../page.module.css';

export const dynamic = 'force-dynamic';

interface VerifyPasswordPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function VerifyPasswordPage({ searchParams }: VerifyPasswordPageProps) {
  const { token } = await searchParams;
  if (!token) {
    redirect('/login?error=invalid');
  }

  async function verify(formData: FormData) {
    'use server';

    const actionToken = String(formData.get('token') ?? '');
    if (!actionToken) {
      redirect('/login?error=invalid');
    }

    const forwardedFor = (await headers()).get('x-forwarded-for');
    const result = await verifyPasswordEmail(actionToken, forwardedFor);
    redirect(result === 'success' ? '/login?verified=1' : '/register?error=invalid');
  }

  return (
    <main className={styles.page}>
      <Link href="/" className={styles.eyebrowLink}>
        <BrandMark size={18} />
        <span>One Last Note</span>
      </Link>
      <h1 className={styles.title}>Verify your email</h1>
      <p className={styles.lede}>
        Confirm this verification to finish creating your account. This link works once.
      </p>
      <form action={verify}>
        <input type="hidden" name="token" value={token} />
        <button className={styles.button} type="submit">
          Verify email
        </button>
      </form>
    </main>
  );
}
