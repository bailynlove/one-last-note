import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { AddNoteTrigger } from '../../../../components/AddNoteModal';
import { ArrowRightIcon } from '../../../../components/Icons';
import { KnowledgeBaseShell } from '../../../../components/KnowledgeBaseShell';
import shellStyles from '../../../../components/kb-shell.module.css';
import { fetchSessionUser } from '../../../../lib/auth';
import { getKnowledgeBase } from '../../../../lib/knowledge-bases';
import { fileTypeChip, formatBytes, listNotes } from '../../../../lib/notes';
import { readSessionToken } from '../../../../lib/session';
import styles from '../../../workspace.module.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Notes' };
}

export default async function KnowledgeBaseNotesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = await readSessionToken();
  const { id } = await params;
  if (!token) {
    redirect(`/login?next=/knowledge-bases/${id}/notes`);
  }
  const [access, currentUser] = await Promise.all([
    getKnowledgeBase(token, id),
    fetchSessionUser(token),
  ]);
  if (!access.ok) {
    if (access.status === 404) notFound();
    return (
      <main className={styles.page}>
        <p className={`${styles.notice} ${styles.error}`}>{access.detail}</p>
      </main>
    );
  }

  const knowledgeBase = access.data;
  const canManage = knowledgeBase.role === 'owner' || knowledgeBase.role === 'manager';
  const notes = await listNotes(token, id);
  const query = await searchParams;
  const backToNotes = `/knowledge-bases/${id}/notes`;

  return (
    <KnowledgeBaseShell
      id={id}
      name={knowledgeBase.name}
      role={knowledgeBase.role}
      active="notes"
      displayName={currentUser?.displayName}
      counts={{ notes: notes.ok ? notes.data.length : undefined }}
    >
      <header className={shellStyles.pageHeader}>
        <div>
          <p className={shellStyles.headerKicker}>NOTES · {knowledgeBase.name}</p>
          <h1 className={shellStyles.heading}>Notes</h1>
          <p className={shellStyles.lede}>
            Every Note in this Knowledge Base, newest first. Notes keep their Revisions when they
            are shared with another Knowledge Base.
          </p>
        </div>

        {canManage ? (
          <div className={shellStyles.headerActions}>
            <AddNoteTrigger knowledgeBaseId={id} returnTo={backToNotes} />
          </div>
        ) : null}
      </header>

      {typeof query.error === 'string' ? (
        <p className={shellStyles.errorBanner} role="alert">
          {query.error}
        </p>
      ) : null}

      {notes.ok ? (
        <section className={shellStyles.sheetCard}>
          <div className={shellStyles.sheetHeader}>
            <div className={shellStyles.sheetTitleGroup}>
              <h2 className={shellStyles.sheetTitle}>All Notes</h2>
              <span className={shellStyles.countPill}>{notes.data.length}</span>
            </div>
          </div>
          {notes.data.length === 0 ? (
            <div className={shellStyles.emptyWell}>
              No Notes yet.{' '}
              {canManage
                ? 'Use + Add Note above to upload a file or capture a web page.'
                : 'Notes added by Managers or the Owner will appear here.'}
            </div>
          ) : (
            <ul className={shellStyles.noteList}>
              {notes.data.map((note) => (
                <li key={note.id} className={shellStyles.noteRow}>
                  <div className={shellStyles.noteRowMain}>
                    <span className={shellStyles.fileKindChip}>
                      {fileTypeChip(note.latestRevision?.originalFilename)}
                    </span>
                    <div className={shellStyles.noteRowText}>
                      <Link
                        className={shellStyles.noteTitleLink}
                        href={`/notes/${note.id}?kb=${id}`}
                      >
                        {note.title}
                      </Link>
                      {note.latestRevision ? (
                        <div className={shellStyles.noteMeta}>
                          <span>{note.latestRevision.originalFilename}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatBytes(note.latestRevision.byteSize)}</span>
                          <span className={shellStyles.statusChip}>
                            {note.latestRevision.status}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <Link className={shellStyles.openActionLink} href={`/notes/${note.id}?kb=${id}`}>
                    <span>Open</span>
                    <ArrowRightIcon size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <p className={shellStyles.errorBanner} role="alert">
          {notes.detail}
        </p>
      )}
    </KnowledgeBaseShell>
  );
}
