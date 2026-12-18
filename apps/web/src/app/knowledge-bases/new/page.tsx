import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BrandMark } from '../../../components/Icons';
import { NewKnowledgeBaseCard } from '../../../components/NewKnowledgeBaseCard';
import styles from '../../../components/new-kb-window.module.css';
import { readSessionToken } from '../../../lib/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'New Knowledge Base' };

export default async function NewKnowledgeBasePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const token = await readSessionToken();
  if (!token) {
    redirect('/login?next=/knowledge-bases/new');
  }
  const { error } = await searchParams;

  return (
    <div className={styles.standaloneStage}>
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={`${styles.lightOrb} ${styles.orbCobalt}`} />
        <div className={`${styles.lightOrb} ${styles.orbWarm}`} />
        <div className={`${styles.lightOrb} ${styles.orbSky}`} />
      </div>

      <header className={styles.standaloneHeader}>
        <Link href="/" className={styles.standaloneBrand}>
          <BrandMark size={19} />
          <span>One Last Note</span>
        </Link>
      </header>

      <main className={styles.standaloneCenter}>
        <NewKnowledgeBaseCard error={error} />
      </main>
    </div>
  );
}
