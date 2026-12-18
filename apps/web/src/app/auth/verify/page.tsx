import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandMark } from '../../../components/Icons';
import styles from '../../page.module.css';

export const dynamic = 'force-dynamic';

interface VerifyPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const { token } = await searchParams;
  if (!token) {
    redirect('/login?error=invalid');
  }

  return (
    <main className={styles.page}>
      <Link href="/" className={styles.eyebrowLink}>
        <BrandMark size={18} />
        <span>One Last Note</span>
      </Link>
      <h1 className={styles.title}>Continue sign-in</h1>
      <p className={styles.lede}>
        Confirm this sign-in to finish connecting your account. This link works once.
      </p>
      <form action="/auth/verify/confirm" method="post">
        <input type="hidden" name="token" value={token} />
        <button className={styles.button} type="submit">
          Continue
        </button>
      </form>
    </main>
  );
}
