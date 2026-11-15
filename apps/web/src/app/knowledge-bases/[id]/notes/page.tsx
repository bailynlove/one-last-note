import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getKnowledgeBase } from '../../../../lib/knowledge-bases';
import { formatBytes, listNotes } from '../../../../lib/notes';
import { readSessionToken } from '../../../../lib/session';
import { uploadNoteAction } from '../../../notes/actions';
import { capturePageAction } from '../../../notes/capture-actions';
import styles from '../../../workspace.module.css';
import { KnowledgeBaseNav } from '../KnowledgeBaseNav';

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
  const access = await getKnowledgeBase(token, id);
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
    <main className={styles.page}>
      <div className={styles.topbar}>
        <a className={styles.brand} href="/">
          one last note
        </a>
        <div className={styles.identity}>
          <a className={styles.textButton} href="/">
            All Knowledge Bases
          </a>
          <span className={styles.role}>{knowledgeBase.role}</span>
        </div>
      </div>

      <div className={styles.layout}>
        <KnowledgeBaseNav id={id} role={knowledgeBase.role} active="notes" />

        <section className={styles.main}>
          <h1 className={styles.heading}>{knowledgeBase.name}</h1>
          <p className={styles.lede}>
            Every Note in this Knowledge Base, newest first. Notes keep their Revisions when they
            are shared with another Knowledge Base.
          </p>

          {typeof query.error === 'string' ? (
            <p className={`${styles.notice} ${styles.error}`}>{query.error}</p>
          ) : null}

          {notes.ok ? (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Notes</h2>
                <span className={styles.badge}>{notes.data.length}</span>
              </div>
              {notes.data.length === 0 ? (
                <p className={styles.empty}>
                  No Notes yet. Upload a PDF, image, HTML, or text original to start.
                </p>
              ) : (
                <ul className={styles.plainList}>
                  {notes.data.map((note) => (
                    <li key={note.id}>
                      <a className={styles.textButton} href={`/notes/${note.id}?kb=${id}`}>
                        {note.title}
                      </a>{' '}
                      {note.latestRevision ? (
                        <span className={styles.muted}>
                          {note.latestRevision.originalFilename} ·{' '}
                          {formatBytes(note.latestRevision.byteSize)} · {note.latestRevision.status}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : (
            <p className={`${styles.notice} ${styles.error}`}>{notes.detail}</p>
          )}

          {canManage ? (
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Add Notes</h2>
              </div>
              <form action={capturePageAction} className={styles.form}>
                <input type="hidden" name="knowledgeBaseId" value={id} />
                <input type="hidden" name="returnTo" value={backToNotes} />
                <label className={styles.label}>
                  Capture a web page
                  <input
                    className={styles.input}
                    name="url"
                    type="url"
                    placeholder="https://example.com/article"
                    required
                  />
                </label>
                <button className={styles.button} type="submit">
                  Capture page
                </button>
              </form>
              <form action={uploadNoteAction} className={styles.form} encType="multipart/form-data">
                <input type="hidden" name="knowledgeBaseId" value={id} />
                <input type="hidden" name="returnTo" value={backToNotes} />
                <label className={styles.label}>
                  Title (optional)
                  <input className={styles.input} name="title" maxLength={200} />
                </label>
                <label className={styles.label}>
                  Original
                  <input
                    className={styles.input}
                    type="file"
                    name="file"
                    required
                    accept=".pdf,.md,.markdown,.txt,.html,.htm,.png,.jpg,.jpeg,.gif,.webp"
                  />
                </label>
                <button className={styles.button} type="submit">
                  Upload Note
                </button>
              </form>
            </section>
          ) : null}
        </section>
      </div>
    </main>
  );
}
