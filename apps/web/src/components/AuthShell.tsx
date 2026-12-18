import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from '../app/page.module.css';
import { BrandMark } from './Icons';

type AuthShellProps = {
  children: ReactNode;
};

export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className={styles.authViewport}>
      <main className={styles.authMain}>
        <Link href="/" className={styles.brandWordmark}>
          <BrandMark size={20} />
          <span>One Last Note</span>
        </Link>
        {children}
      </main>

      <aside className={styles.authVignette} aria-label="Editorial reading preview">
        <div className={styles.vignetteKicker}>
          <span>Knowledge Base · Distributed Storage</span>
          <span className={styles.vignetteRevBadge}>Rev 3 · Immutable</span>
        </div>

        <div className={styles.vignetteSheet}>
          <h2 className={styles.vignetteSheetTitle}>
            Tail-Latency Isolation Under Compaction Bursts
          </h2>
          <p className={styles.vignetteProse}>
            Interactive read paths still suffer abrupt stalls whenever background merges saturate
            device queues.{' '}
            <mark className={styles.vignetteMark}>
              Separating write-ahead flush queues from background SSTable merges keeps p99 read
              latency flat below 14ms
            </mark>{' '}
            without altering the on-disk file format.
          </p>
        </div>

        <div className={styles.vignetteGlassCard}>
          <div className={styles.vignetteGlassHead}>
            <span className={styles.vignetteAuthor}>
              <span className={styles.vignetteDot} aria-hidden="true" />
              Devon Park · Viewer
            </span>
            <span className={styles.vignetteMeta}>Anchored Comment</span>
          </div>
          <p className={styles.vignetteComment}>
            Matches cluster-eu-west telemetry after raising read I/O priority. Scoped only to this
            Knowledge Base.
          </p>
        </div>

        <div className={styles.vignetteFooter}>
          <span>Scoped per Knowledge Base</span>
          <span>Owner · Manager · Viewer</span>
        </div>
      </aside>
    </div>
  );
}
