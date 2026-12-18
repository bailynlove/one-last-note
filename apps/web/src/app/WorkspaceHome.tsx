'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  BrandMark,
  CommentIcon,
  HistoryIcon,
  KeyIcon,
  LibraryIcon,
  LogOutIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '../components/Icons';
import { NewKnowledgeBaseCard } from '../components/NewKnowledgeBaseCard';
import type { KnowledgeBaseAccess } from '../lib/knowledge-bases';
import styles from './workspace-home.module.css';

type WorkspaceHomeProps = {
  displayName: string;
  items: KnowledgeBaseAccess[];
  error?: string;
};

type RoleFilter = 'all' | 'owner' | 'manager' | 'viewer';

const ROLE_FILTERS: readonly { key: RoleFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'owner', label: 'Owner' },
  { key: 'manager', label: 'Manager' },
  { key: 'viewer', label: 'Viewer' },
];

function initials(displayName: string): string {
  return (
    displayName
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'U'
  );
}

function monogram(name: string): string {
  const ch = name.trim().charAt(0).toUpperCase();
  return ch || 'K';
}

function formatRole(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function WorkspaceHome({ displayName, items, error }: WorkspaceHomeProps) {
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const newBtnRef = useRef<HTMLButtonElement>(null);

  const totalCount = items.length;
  const ownedCount = useMemo(() => items.filter((kb) => kb.role === 'owner').length, [items]);
  const sharedCount = totalCount - ownedCount;

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((kb) => {
      if (roleFilter !== 'all' && kb.role !== roleFilter) {
        return false;
      }
      if (!normalized) {
        return true;
      }
      return (
        kb.name.toLowerCase().includes(normalized) ||
        (kb.description?.toLowerCase().includes(normalized) ?? false)
      );
    });
  }, [items, query, roleFilter]);

  const closeModal = useCallback(() => {
    setIsNewModalOpen(false);
    window.requestAnimationFrame(() => {
      newBtnRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!isNewModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isNewModalOpen, closeModal]);

  const handleGlassPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  return (
    <div className={styles.shell}>
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={`${styles.lightOrb} ${styles.orbCobalt}`} />
        <div className={`${styles.lightOrb} ${styles.orbWarm}`} />
        <div className={`${styles.lightOrb} ${styles.orbSky}`} />
      </div>

      <div className={styles.layout}>
        <aside
          className={styles.glassRail}
          aria-label="Workspace navigation"
          onPointerMove={handleGlassPointerMove}
        >
          <div className={styles.railTop}>
            <div className={styles.railBrandRow}>
              <Link href="/" className={styles.railBrand}>
                <BrandMark size={20} />
                <span>One Last Note</span>
              </Link>
              <span className={styles.railWorkspaceTag}>WORKSPACE</span>
            </div>

            <nav aria-label="Primary workspace">
              <ul className={styles.navList}>
                <li>
                  <Link href="/" className={`${styles.navLink} ${styles.navLinkActive}`}>
                    <span className={styles.navLinkLabel}>
                      <LibraryIcon size={15} />
                      <span>Knowledge Bases</span>
                    </span>
                    <span className={styles.navCount}>{totalCount}</span>
                  </Link>
                </li>
                <li>
                  <Link href="/settings/agent-tokens" className={styles.navLink}>
                    <span className={styles.navLinkLabel}>
                      <KeyIcon size={15} />
                      <span>Agent access</span>
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/knowledge-bases/trash" className={styles.navLink}>
                    <span className={styles.navLinkLabel}>
                      <TrashIcon size={15} />
                      <span>Trash</span>
                    </span>
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className={styles.railMiddle}>
            {items.length > 0 ? (
              <div className={styles.railSection}>
                <div className={styles.railSectionHead}>
                  <span className={styles.railSectionTitle}>Your Bases</span>
                  <span className={styles.railSummary}>
                    {ownedCount} owned · {sharedCount} shared
                  </span>
                </div>
                <ul className={styles.kbJumpList}>
                  {items.map((kb) => (
                    <li key={kb.id}>
                      <Link href={`/knowledge-bases/${kb.id}`} className={styles.kbJumpLink}>
                        <span className={styles.kbMonogramSmall} aria-hidden="true">
                          {monogram(kb.name)}
                        </span>
                        <span className={styles.kbJumpName}>{kb.name}</span>
                        <span className={styles.kbJumpRole}>{formatRole(kb.role)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className={styles.quickGuideCard}>
                <span className={styles.railSectionTitle}>Quick Guide</span>
                <dl className={styles.guideList}>
                  <div className={styles.guideRow}>
                    <dt>Roles</dt>
                    <dd>Owner · Manager · Viewer</dd>
                  </div>
                  <div className={styles.guideRow}>
                    <dt>History</dt>
                    <dd>Immutable Revisions</dd>
                  </div>
                  <div className={styles.guideRow}>
                    <dt>Recovery</dt>
                    <dd>30-day Trash</dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          <div className={styles.accountDock}>
            <div className={styles.accountIdentity}>
              <span className={styles.avatar} aria-hidden="true">
                {initials(displayName)}
              </span>
              <span className={styles.accountName} title={displayName}>
                {displayName}
              </span>
            </div>
            <form action="/logout" method="post">
              <button type="submit" className={styles.signOutBtn} aria-label="Sign out">
                <LogOutIcon size={14} />
                <span>Sign out</span>
              </button>
            </form>
          </div>
        </aside>

        <main className={styles.main}>
          <header className={styles.pageHeader}>
            <div>
              <p className={styles.headerKicker}>LIBRARY · KNOWLEDGE BASES</p>
              <h1 className={styles.heading}>Knowledge Bases</h1>
              <p className={styles.lede}>
                Each Knowledge Base keeps its own Notes, Revisions, Relations, and anchored
                discussions.
              </p>
            </div>
            <button
              ref={newBtnRef}
              type="button"
              className={styles.primaryAction}
              onClick={() => setIsNewModalOpen(true)}
            >
              <PlusIcon size={15} />
              <span>New Knowledge Base</span>
            </button>
          </header>

          {error ? (
            <p className={styles.errorNotice} role="alert">
              {error}
            </p>
          ) : null}

          {items.length === 0 ? (
            <section className={styles.welcomeSheet} aria-labelledby="welcome-heading">
              <div className={styles.welcomeIntro}>
                <h2 id="welcome-heading" className={styles.welcomeTitle}>
                  Your library is ready
                </h2>
                <p className={styles.welcomeCopy}>
                  Use <strong>+ New Knowledge Base</strong> above to create your first shared
                  reading space.
                </p>
              </div>

              <div className={styles.capabilityGrid}>
                <article className={styles.capabilityWell}>
                  <span className={styles.capabilityIcon} aria-hidden="true">
                    <HistoryIcon size={17} />
                  </span>
                  <h3 className={styles.capabilityTitle}>Immutable Revisions</h3>
                  <p className={styles.capabilityCopy}>
                    Upload PDFs, markdown, or Chrome Saver captures; older files stay preserved.
                  </p>
                </article>

                <article className={styles.capabilityWell}>
                  <span className={styles.capabilityIcon} aria-hidden="true">
                    <CommentIcon size={17} />
                  </span>
                  <h3 className={styles.capabilityTitle}>Scoped Discussions</h3>
                  <p className={styles.capabilityCopy}>
                    Anchored Comments, Marks, and Relations stay isolated inside each Knowledge
                    Base.
                  </p>
                </article>

                <article className={styles.capabilityWell}>
                  <span className={styles.capabilityIcon} aria-hidden="true">
                    <KeyIcon size={17} />
                  </span>
                  <h3 className={styles.capabilityTitle}>Roles &amp; MCP Agents</h3>
                  <p className={styles.capabilityCopy}>
                    Invite Managers or Viewers and issue role-scoped personal access tokens.
                  </p>
                </article>
              </div>
            </section>
          ) : (
            <div className={styles.libraryStage}>
              <div className={styles.filterToolbar}>
                <label className={styles.searchField}>
                  <SearchIcon size={15} className={styles.searchIcon} />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search Knowledge Bases…"
                    className={styles.searchInput}
                    aria-label="Search Knowledge Bases"
                  />
                </label>

                <fieldset className={styles.roleFilterGroup} aria-label="Filter by role">
                  {ROLE_FILTERS.map((filter) => (
                    <button
                      key={filter.key}
                      type="button"
                      aria-pressed={roleFilter === filter.key}
                      onClick={() => setRoleFilter(filter.key)}
                      className={`${styles.roleFilterBtn} ${
                        roleFilter === filter.key ? styles.roleFilterBtnActive : ''
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </fieldset>
              </div>

              <section className={styles.manuscriptSheet} aria-label="Knowledge Base list">
                {filteredItems.length === 0 ? (
                  <div className={styles.noMatches}>
                    <p className={styles.noMatchesText}>
                      No Knowledge Bases match your current search or role filter.
                    </p>
                    <button
                      type="button"
                      className={styles.clearFilterBtn}
                      onClick={() => {
                        setQuery('');
                        setRoleFilter('all');
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.indexTable}>
                      <thead>
                        <tr>
                          <th>Knowledge Base</th>
                          <th>Your role</th>
                          <th className={styles.actionCol}>Open</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredItems.map((kb) => (
                          <tr key={kb.id}>
                            <td>
                              <div className={styles.kbRowTitleWrap}>
                                <span className={styles.kbRowMonogram} aria-hidden="true">
                                  {monogram(kb.name)}
                                </span>
                                <div>
                                  <Link
                                    href={`/knowledge-bases/${kb.id}`}
                                    className={styles.kbTitleLink}
                                  >
                                    {kb.name}
                                  </Link>
                                  <div className={styles.kbDesc}>
                                    {kb.description || 'No description yet.'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className={styles.roleCell}>
                              <span className={styles.roleBadge}>{formatRole(kb.role)}</span>
                            </td>
                            <td className={styles.actionCol}>
                              <Link
                                href={`/knowledge-bases/${kb.id}/notes`}
                                className={styles.openLink}
                              >
                                <span>Open Notes</span>
                                <ArrowRightIcon size={14} />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          <p className={styles.footnote}>
            Membership determines what you can edit. Original files and prior Revisions remain
            preserved.
          </p>
        </main>
      </div>

      {isNewModalOpen ? (
        <div className={styles.modalLayer}>
          <button
            type="button"
            className={styles.modalBackdrop}
            aria-label="Close New Knowledge Base window"
            onClick={closeModal}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-kb-dialog-title"
            className={styles.modalWindow}
          >
            <NewKnowledgeBaseCard
              titleId="new-kb-dialog-title"
              onClose={closeModal}
              autoFocusName
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
