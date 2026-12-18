'use client';

import Link from 'next/link';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  BrandMark,
  FileTextIcon,
  GlobeIcon,
  HistoryIcon,
  KeyIcon,
  LibraryIcon,
} from '../components/Icons';
import styles from './landing.module.css';

type SpecimenFocus = 'comment' | 'highlight' | 'revision';

const LENS_OPTIONS: readonly { key: SpecimenFocus; label: string }[] = [
  { key: 'comment', label: 'Anchored Comment' },
  { key: 'highlight', label: 'KB Highlight' },
  { key: 'revision', label: 'Rev 3 History' },
];

const SPECIMEN_NOTES = [
  {
    title: 'Tail-Latency Isolation',
    kind: 'PDF',
    rev: 'Rev 3',
    active: true,
  },
  {
    title: 'NVMe Queue Telemetry',
    kind: 'MD',
    rev: 'Rev 2',
    active: false,
  },
  {
    title: 'LSM Compaction Notes',
    kind: 'WEB',
    rev: 'Rev 1',
    active: false,
  },
] as const;

export function LandingPage() {
  const [focus, setFocus] = useState<SpecimenFocus>('comment');
  const [autoCycle, setAutoCycle] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [revealedRows, setRevealedRows] = useState<Record<number, boolean>>({});
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

  const handleGlassPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!autoCycle) return;
    const order: SpecimenFocus[] = ['comment', 'highlight', 'revision'];
    const id = window.setInterval(() => {
      setFocus((prev) => order[(order.indexOf(prev) + 1) % order.length] ?? 'comment');
    }, 4600);
    return () => window.clearInterval(id);
  }, [autoCycle]);

  useEffect(() => {
    const revealVisibleInViewport = () => {
      rowRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94 && rect.bottom > 0) {
          setRevealedRows((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
        }
      });
    };

    revealVisibleInViewport();

    if (typeof IntersectionObserver === 'undefined') {
      setRevealedRows({ 0: true, 1: true, 2: true });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.rowIdx);
          if (entry.isIntersecting && !Number.isNaN(idx)) {
            setRevealedRows((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' },
    );

    rowRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const selectFocus = (next: SpecimenFocus) => {
    setAutoCycle(false);
    setFocus(next);
  };

  const lensIndex = Math.max(
    0,
    LENS_OPTIONS.findIndex((option) => option.key === focus),
  );

  return (
    <div className={styles.landing}>
      {/* Ambient luminous field refracted by Liquid Glass chrome */}
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={`${styles.lightOrb} ${styles.orbCobalt}`} />
        <div className={`${styles.lightOrb} ${styles.orbWarm}`} />
        <div className={`${styles.lightOrb} ${styles.orbMist}`} />
      </div>

      {/* Compact Floating Liquid Glass Header Capsule */}
      <div className={styles.navAnchor}>
        <header
          className={`${styles.headerGlass} ${scrolled ? styles.headerGlassScrolled : ''}`}
          onPointerMove={handleGlassPointerMove}
        >
          <Link href="/" className={styles.wordmark}>
            <BrandMark size={19} />
            <span>One Last Note</span>
          </Link>

          <nav className={styles.headerSections} aria-label="Page sections">
            <a href="#reader" className={styles.navLink}>
              Reader
            </a>
            <a href="#knowledge-bases" className={styles.navLink}>
              Knowledge Bases
            </a>
            <a href="#agents" className={styles.navLink}>
              Agents
            </a>
          </nav>

          <nav className={styles.navLinks} aria-label="Account">
            <Link href="/register" className={styles.navLink}>
              Create account
            </Link>
            <Link href="/login" className={styles.navSignInGlass}>
              Sign in
            </Link>
          </nav>
        </header>
      </div>

      <main className={styles.main}>
        <section className={styles.heroBlock}>
          <p className={styles.heroEdition}>COLLABORATIVE READING &amp; KNOWLEDGE BASES</p>

          <h1 className={styles.heroTitle}>
            <span className={styles.lineMask}>
              <span className={`${styles.lineReveal} ${styles.lineDelay1}`}>
                Read deeply together, without
              </span>
            </span>
            <span className={styles.lineMask}>
              <span className={`${styles.lineReveal} ${styles.lineDelay2}`}>
                losing the <em className={styles.heroItalic}>margin notes</em>.
              </span>
            </span>
          </h1>

          <p className={`${styles.heroLead} ${styles.fadeUpDelay3}`}>
            Collect PDFs, markdown, and web captures into shared Knowledge Bases where every
            Revision, Highlight, and Comment stays anchored to the source.
          </p>

          <div className={`${styles.heroAction} ${styles.fadeUpDelay4}`}>
            <Link
              href="/login"
              className={styles.liquidPrimaryBtn}
              onPointerMove={handleGlassPointerMove}
            >
              <span>Open workspace</span>
              <span className={styles.liquidBtnArrow} aria-hidden="true">
                <ArrowRightIcon size={16} />
              </span>
            </Link>
            <a href="#reader" className={styles.heroSecondaryBtn}>
              Explore the reader
            </a>
          </div>
        </section>

        {/* Interactive Liquid Glass Manuscript Specimen */}
        <section
          id="reader"
          className={`${styles.specimenGlassShell} ${styles.stageRise}`}
          onPointerMove={handleGlassPointerMove}
          aria-label="Interactive reading preview"
        >
          <div className={styles.specimenSpecular} aria-hidden="true" />

          <div className={styles.specimenTop}>
            <span className={styles.specimenPath}>
              Distributed Storage / Tail-Latency Isolation.pdf
            </span>

            <div className={styles.specimenTopRight}>
              <ul className={styles.avatarStack} aria-label="Knowledge Base collaborators">
                <li className={styles.miniAvatar} title="Devon Park · Viewer">
                  DP
                </li>
                <li className={styles.miniAvatar} title="Sora Sato · Manager">
                  SS
                </li>
                <li className={styles.miniAvatar} title="Maya Lin · Owner">
                  ML
                </li>
              </ul>

              <div
                className={styles.glassLensGroup}
                role="tablist"
                aria-label="Inspect capability"
                style={{ '--lens-idx': lensIndex } as CSSProperties}
              >
                <span className={styles.glassLensThumb} aria-hidden="true" />
                {LENS_OPTIONS.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    role="tab"
                    aria-selected={focus === option.key}
                    className={`${styles.glassLensBtn} ${
                      focus === option.key ? styles.glassLensBtnActive : ''
                    }`}
                    onClick={() => selectFocus(option.key)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.specimenPaper}>
            <div className={styles.specimenWorkspaceGrid}>
              <aside className={styles.specimenSidebar} aria-label="Knowledge Base notes">
                <div className={styles.specimenSidebarHead}>
                  <span className={styles.specimenSidebarKicker}>Knowledge Base</span>
                  <span className={styles.specimenSidebarName}>Distributed Storage</span>
                </div>

                <ul className={styles.specimenNoteList}>
                  {SPECIMEN_NOTES.map((note) => (
                    <li
                      key={note.title}
                      className={`${styles.specimenNoteItem} ${
                        note.active ? styles.specimenNoteItemActive : ''
                      }`}
                    >
                      <span className={styles.specimenNoteTitle}>{note.title}</span>
                      <span className={styles.specimenNoteMeta}>
                        <span className={styles.specimenKindBadge}>{note.kind}</span>
                        <span>{note.rev}</span>
                      </span>
                    </li>
                  ))}
                </ul>

                <div className={styles.specimenSidebarFoot}>
                  <span>3 members</span>
                  <span>Owner · Manager · Viewer</span>
                </div>
              </aside>

              <article className={styles.specimenBody}>
                {focus === 'revision' ? (
                  <div className={styles.revisionMicroBar} role="status">
                    <div className={styles.revisionMicroPills}>
                      <span className={styles.revisionMicroPillActive}>Rev 3 · Current</span>
                      <span className={styles.revisionMicroPill}>Rev 2</span>
                      <span className={styles.revisionMicroPill}>Rev 1</span>
                    </div>
                    <span className={styles.revisionMicroNote}>
                      File replaced by Maya Lin · Text &amp; PDF Anchors preserved
                    </span>
                  </div>
                ) : null}

                <div className={styles.specimenChips}>
                  <span className={styles.specimenChip}>PDF · 14 pages</span>
                  <span className={styles.specimenChipMono}>Rev 3 · Immutable</span>
                </div>

                <h2 className={styles.specimenHeading}>
                  Why compaction bursts corrupt tail latency
                </h2>

                <p className={styles.specimenProse}>
                  Modern LSM-tree storage engines deliver predictable throughput on steady
                  workloads, yet interactive read paths still suffer abrupt stalls whenever
                  background merges saturate device queues.{' '}
                  <mark
                    className={`${styles.inlineMark} ${styles.inlineCommentMark} ${
                      focus === 'comment' ? styles.inlineMarkSwept : ''
                    } ${focus === 'revision' ? styles.inlineRevisionVerified : ''}`}
                  >
                    Separating write-ahead flush queues from background SSTable merges keeps p99
                    read latency flat below 14ms even during full-level compaction.
                    <button
                      type="button"
                      aria-label="Inspect comment §1"
                      aria-pressed={focus === 'comment'}
                      onClick={() => selectFocus('comment')}
                      className={`${styles.inlineAnchorBtn} ${
                        focus === 'comment' ? styles.inlineAnchorBtnActive : ''
                      }`}
                    >
                      §1
                    </button>
                  </mark>{' '}
                  Crucially, this isolation requires no change to the on-disk file format.
                </p>

                <p className={styles.specimenProse}>
                  When benchmark datasets are replaced with newer test runs, earlier revisions
                  remain immutable and readable alongside their anchored commentary.{' '}
                  <mark
                    className={`${styles.inlineMark} ${styles.inlineHighlightMark} ${
                      focus === 'highlight' ? styles.inlineHighlightSwept : ''
                    } ${focus === 'revision' ? styles.inlineRevisionVerified : ''}`}
                  >
                    Teams reviewing the same Note in two separate Knowledge Bases keep completely
                    independent discussions.
                    <button
                      type="button"
                      aria-label="Inspect highlight §2"
                      aria-pressed={focus === 'highlight'}
                      onClick={() => selectFocus('highlight')}
                      className={`${styles.inlineAnchorBtn} ${
                        focus === 'highlight' ? styles.inlineAnchorBtnActive : ''
                      }`}
                    >
                      §2
                    </button>
                  </mark>
                </p>
              </article>

              <aside className={styles.specimenMargin} aria-label="Sample margin annotations">
                <button
                  type="button"
                  className={`${styles.glassMarginCard} ${
                    focus === 'comment' ? styles.glassMarginCardActive : ''
                  }`}
                  onPointerMove={handleGlassPointerMove}
                  onClick={() => selectFocus('comment')}
                >
                  <div className={styles.marginHead}>
                    <span className={styles.marginAuthorGroup}>
                      <span
                        className={`${styles.marginIndicatorDot} ${styles.marginDotCobalt}`}
                        aria-hidden="true"
                      />
                      <span className={styles.marginAuthor}>Devon Park</span>
                    </span>
                    <span className={styles.marginBadge}>§1 · Comment</span>
                  </div>
                  <p className={styles.marginText}>
                    Matches cluster-eu-west after raising read I/O priority. Linked to the NVMe
                    queue telemetry Note.
                  </p>
                </button>

                <button
                  type="button"
                  className={`${styles.glassMarginCard} ${
                    focus === 'highlight' ? styles.glassMarginCardActive : ''
                  }`}
                  onPointerMove={handleGlassPointerMove}
                  onClick={() => selectFocus('highlight')}
                >
                  <div className={styles.marginHead}>
                    <span className={styles.marginAuthorGroup}>
                      <span
                        className={`${styles.marginIndicatorDot} ${styles.marginDotAmber}`}
                        aria-hidden="true"
                      />
                      <span className={styles.marginAuthor}>Sora Sato</span>
                    </span>
                    <span className={styles.marginBadge}>§2 · Highlight</span>
                  </div>
                  <p className={styles.marginText}>
                    Visible only inside Distributed Storage Reading — never leaks into Q4
                    Architecture RFCs.
                  </p>
                </button>

                <button
                  type="button"
                  className={`${styles.glassMarginCard} ${
                    focus === 'revision' ? styles.glassMarginCardActive : ''
                  }`}
                  onPointerMove={handleGlassPointerMove}
                  onClick={() => selectFocus('revision')}
                >
                  <div className={styles.marginHead}>
                    <span className={styles.marginAuthorGroup}>
                      <span
                        className={`${styles.marginIndicatorDot} ${styles.marginDotInk}`}
                        aria-hidden="true"
                      />
                      <span className={styles.marginAuthor}>Maya Lin</span>
                    </span>
                    <span className={styles.marginBadge}>Rev 3 · Current</span>
                  </div>
                  <p className={styles.marginText}>
                    Prior files (Rev 1 &amp; Rev 2) remain immutable and viewable with their exact
                    text and PDF Anchors intact.
                  </p>
                </button>
              </aside>
            </div>
          </div>
        </section>

        {/* Enriched Below-the-Fold Editorial Capabilities */}
        <section className={styles.editorialIndex} aria-label="Core capabilities">
          <div
            ref={(el) => {
              rowRefs.current[0] = el;
            }}
            data-row-idx={0}
            className={`${styles.editorialRow} ${
              revealedRows[0] ? styles.editorialRowVisible : ''
            }`}
          >
            <div className={styles.editorialTextCol}>
              <span className={styles.editorialNumber}>
                <HistoryIcon size={14} />
                <span>01 / Revisions</span>
              </span>
              <h2 className={styles.editorialRowTitle}>Immutable Revisions</h2>
              <p className={styles.editorialRowCopy}>
                Replace a file without rewriting history. Prior Revisions stay viewable alongside
                every anchored Comment, Mark, and Content Reference.
              </p>
            </div>

            <div className={styles.proofCard}>
              <div className={styles.proofCardHeader}>
                <span>Revision Ledger · Tail-Latency Isolation</span>
                <span className={styles.proofTag}>Immutable</span>
              </div>
              <div className={styles.proofStack}>
                <div className={`${styles.proofRow} ${styles.proofRowActive}`}>
                  <span className={styles.proofRevBadge}>Rev 3</span>
                  <span className={styles.proofRowText}>Updated benchmark tables (PDF · 14p)</span>
                  <span className={styles.proofRowStatus}>Current</span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofRevBadge}>Rev 2</span>
                  <span className={styles.proofRowText}>Added EU-West p99 histogram</span>
                  <span className={styles.proofRowMuted}>Preserved</span>
                </div>
                <div className={styles.proofRow}>
                  <span className={styles.proofRevBadge}>Rev 1</span>
                  <span className={styles.proofRowText}>Initial draft upload</span>
                  <span className={styles.proofRowMuted}>Preserved</span>
                </div>
              </div>
            </div>
          </div>

          <div
            id="knowledge-bases"
            ref={(el) => {
              rowRefs.current[1] = el;
            }}
            data-row-idx={1}
            className={`${styles.editorialRow} ${
              revealedRows[1] ? styles.editorialRowVisible : ''
            }`}
          >
            <div className={styles.editorialTextCol}>
              <span className={styles.editorialNumber}>
                <LibraryIcon size={14} />
                <span>02 / Knowledge Bases</span>
              </span>
              <h2 className={styles.editorialRowTitle}>Knowledge Base boundaries</h2>
              <p className={styles.editorialRowCopy}>
                One Note can belong to multiple Knowledge Bases while Comments, Marks, Relations,
                and roles (Owner, Manager, Viewer) stay strictly scoped to each one.
              </p>
            </div>

            <div className={styles.proofCard}>
              <div className={styles.proofCardHeader}>
                <span>
                  <FileTextIcon size={13} /> Shared Note · Tail-Latency Isolation
                </span>
                <span className={styles.proofTag}>2 Associations</span>
              </div>
              <div className={styles.boundaryGrid}>
                <div className={styles.boundaryBox}>
                  <div className={styles.boundaryHead}>
                    <strong>Distributed Storage Reading</strong>
                    <span className={styles.rolePill}>Manager</span>
                  </div>
                  <p className={styles.boundaryMeta}>4 Comments · 2 Marks · 3 Relations</p>
                </div>
                <div className={styles.boundaryBox}>
                  <div className={styles.boundaryHead}>
                    <strong>Q4 Architecture RFCs</strong>
                    <span className={styles.rolePill}>Viewer</span>
                  </div>
                  <p className={styles.boundaryMeta}>Isolated margin · 0 leaked threads</p>
                </div>
              </div>
            </div>
          </div>

          <div
            id="agents"
            ref={(el) => {
              rowRefs.current[2] = el;
            }}
            data-row-idx={2}
            className={`${styles.editorialRow} ${
              revealedRows[2] ? styles.editorialRowVisible : ''
            }`}
          >
            <div className={styles.editorialTextCol}>
              <span className={styles.editorialNumber}>
                <KeyIcon size={14} />
                <span>03 / Chrome Saver &amp; Agents</span>
              </span>
              <h2 className={styles.editorialRowTitle}>Chrome Saver &amp; MCP Agents</h2>
              <p className={styles.editorialRowCopy}>
                Distill web pages into clean HTML Notes with source metadata intact, and grant
                Agents scoped personal access tokens bound by your Knowledge Base permissions.
              </p>
            </div>

            <div className={styles.proofCard}>
              <div className={styles.proofCardHeader}>
                <span>
                  <GlobeIcon size={13} /> Chrome Saver + Scoped Agent Token
                </span>
                <span className={styles.proofTag}>MCP Ready</span>
              </div>
              <div className={styles.agentProofBody}>
                <div className={styles.saverLine}>
                  <span className={styles.saverChip}>Chrome Saver</span>
                  <span className={styles.saverMeta}>
                    Distills readable HTML Note · retains source URL
                  </span>
                </div>
                <div className={styles.tokenBox}>
                  <div className={styles.tokenTop}>
                    <span className={styles.tokenPrefix}>
                      <KeyIcon size={13} />
                      <code>oln_pat_8f2a••••••••</code>
                    </span>
                    <span className={styles.tokenScopeLabel}>Bound to Viewer role</span>
                  </div>
                  <div className={styles.tokenChips}>
                    <span className={styles.scopeChip}>read:notes</span>
                    <span className={styles.scopeChip}>kb:scoped</span>
                    <span className={styles.scopeChip}>write:comments</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <span className={styles.footerWordmark}>
            <BrandMark size={16} />
            <span>One Last Note</span>
          </span>
          <span className={styles.footerCopy}>
            Notes, Knowledge Bases, Revisions, and anchored discussions.
          </span>
        </div>
        <div className={styles.footerLinks}>
          <Link href="/login" className={styles.footerLink}>
            Sign in
          </Link>
          <Link href="/register" className={styles.footerLink}>
            Create account
          </Link>
        </div>
      </footer>
    </div>
  );
}
