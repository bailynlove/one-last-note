'use client';

import type { KnowledgeBaseRole } from '@oln/domain';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowLeftIcon,
  BrandMark,
  FileTextIcon,
  LibraryIcon,
  LinkIcon,
  MailIcon,
  NetworkIcon,
  PuzzleIcon,
  SettingsIcon,
  TrashIcon,
  UsersIcon,
} from './Icons';
import styles from './kb-shell.module.css';

type KnowledgeBaseShellProps = {
  id: string;
  name: string;
  role: KnowledgeBaseRole;
  active: 'overview' | 'notes' | 'relations' | 'extensions';
  displayName?: string;
  counts?: {
    notes?: number;
    members?: number;
    invitations?: number;
    joinLinks?: number;
    trash?: number;
  };
  children: ReactNode;
};

function monogram(name: string): string {
  const ch = name.trim().charAt(0).toUpperCase();
  return ch || 'K';
}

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

function formatRole(role: KnowledgeBaseRole): string {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

function roleScopeHint(role: KnowledgeBaseRole): string {
  if (role === 'owner') return 'Owner · Full control';
  if (role === 'manager') return 'Manager · Notes & Viewers';
  return 'Viewer · Read, Comment & Mark';
}

export function KnowledgeBaseShell({
  id,
  name,
  role,
  active,
  displayName,
  counts,
  children,
}: KnowledgeBaseShellProps) {
  const canManage = role === 'owner' || role === 'manager';
  const isOwner = role === 'owner';

  const handleGlassPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  const countParts: string[] = [];
  if (counts?.notes !== undefined) {
    countParts.push(`${counts.notes} ${counts.notes === 1 ? 'note' : 'notes'}`);
  }
  if (counts?.members !== undefined) {
    countParts.push(`${counts.members} ${counts.members === 1 ? 'member' : 'members'}`);
  }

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
          aria-label="Knowledge Base navigation"
          onPointerMove={handleGlassPointerMove}
        >
          <div className={styles.railTop}>
            <div className={styles.railBrandRow}>
              <Link href="/" className={styles.railBrand}>
                <BrandMark size={19} />
                <span>One Last Note</span>
              </Link>
              <Link href="/" className={styles.backPill}>
                <ArrowLeftIcon size={13} />
                <span>Bases</span>
              </Link>
            </div>

            <div className={styles.kbIdentityCard}>
              <span className={styles.kbIdentityMonogram} aria-hidden="true">
                {monogram(name)}
              </span>
              <div className={styles.kbIdentityText}>
                <span className={styles.kbIdentityName} title={name}>
                  {name}
                </span>
                <span className={styles.kbIdentityMeta}>
                  <span className={styles.kbIdentityRole}>{formatRole(role)}</span>
                  {countParts.length > 0 ? <span>{countParts.join(' · ')}</span> : null}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.railScroll}>
            <nav className={styles.navSection} aria-label="Knowledge Base views">
              <span className={styles.navSectionTitle}>Views</span>
              <ul className={styles.navList}>
                <li>
                  <Link
                    href={`/knowledge-bases/${id}`}
                    className={`${styles.navLink} ${active === 'overview' ? styles.navLinkActive : ''}`}
                  >
                    <span className={styles.navLinkLabel}>
                      <LibraryIcon size={15} />
                      <span>Overview</span>
                    </span>
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/knowledge-bases/${id}/notes`}
                    className={`${styles.navLink} ${active === 'notes' ? styles.navLinkActive : ''}`}
                  >
                    <span className={styles.navLinkLabel}>
                      <FileTextIcon size={15} />
                      <span>Notes</span>
                    </span>
                    {counts?.notes !== undefined ? (
                      <span
                        className={`${styles.navCount} ${active === 'notes' ? styles.navCountActive : ''}`}
                      >
                        {counts.notes}
                      </span>
                    ) : null}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/knowledge-bases/${id}/relations`}
                    className={`${styles.navLink} ${active === 'relations' ? styles.navLinkActive : ''}`}
                  >
                    <span className={styles.navLinkLabel}>
                      <NetworkIcon size={15} />
                      <span>Relations</span>
                    </span>
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/knowledge-bases/${id}/extensions`}
                    className={`${styles.navLink} ${active === 'extensions' ? styles.navLinkActive : ''}`}
                  >
                    <span className={styles.navLinkLabel}>
                      <PuzzleIcon size={15} />
                      <span>App Extensions</span>
                    </span>
                  </Link>
                </li>
              </ul>
            </nav>

            <nav
              className={`${styles.navSection} ${styles.navSectionManage}`}
              aria-label="Manage Knowledge Base"
            >
              <span className={styles.navSectionTitle}>Manage</span>
              <ul className={styles.navList}>
                <li>
                  <Link href={`/knowledge-bases/${id}#members`} className={styles.navLink}>
                    <span className={styles.navLinkLabel}>
                      <UsersIcon size={15} />
                      <span>Members</span>
                    </span>
                    {counts?.members !== undefined ? (
                      <span className={styles.navCount}>{counts.members}</span>
                    ) : null}
                  </Link>
                </li>
                {canManage ? (
                  <li>
                    <Link href={`/knowledge-bases/${id}#invitations`} className={styles.navLink}>
                      <span className={styles.navLinkLabel}>
                        <MailIcon size={15} />
                        <span>Invitations</span>
                      </span>
                      {counts?.invitations !== undefined ? (
                        <span className={styles.navCount}>{counts.invitations}</span>
                      ) : null}
                    </Link>
                  </li>
                ) : null}
                {isOwner ? (
                  <li>
                    <Link href={`/knowledge-bases/${id}#join-links`} className={styles.navLink}>
                      <span className={styles.navLinkLabel}>
                        <LinkIcon size={15} />
                        <span>Join links</span>
                      </span>
                      {counts?.joinLinks !== undefined ? (
                        <span className={styles.navCount}>{counts.joinLinks}</span>
                      ) : null}
                    </Link>
                  </li>
                ) : null}
                {canManage ? (
                  <li>
                    <Link href={`/knowledge-bases/${id}#trash`} className={styles.navLink}>
                      <span className={styles.navLinkLabel}>
                        <TrashIcon size={15} />
                        <span>Trash</span>
                      </span>
                      {counts?.trash !== undefined ? (
                        <span className={styles.navCount}>{counts.trash}</span>
                      ) : null}
                    </Link>
                  </li>
                ) : null}
                {isOwner ? (
                  <li>
                    <Link href={`/knowledge-bases/${id}#settings`} className={styles.navLink}>
                      <span className={styles.navLinkLabel}>
                        <SettingsIcon size={15} />
                        <span>Settings</span>
                      </span>
                    </Link>
                  </li>
                ) : null}
              </ul>
            </nav>
          </div>

          <div className={styles.roleDock}>
            <span className={styles.roleDockAvatar} aria-hidden="true">
              {displayName ? initials(displayName) : formatRole(role).charAt(0)}
            </span>
            <div className={styles.roleDockText}>
              <span className={styles.roleDockName}>{displayName || formatRole(role)}</span>
              <span className={styles.roleDockScope}>{roleScopeHint(role)}</span>
            </div>
          </div>
        </aside>

        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
