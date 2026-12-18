import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { KnowledgeBaseShell } from '../../../../components/KnowledgeBaseShell';
import shellStyles from '../../../../components/kb-shell.module.css';
import { listAppExtensions } from '../../../../lib/app-extensions';
import { fetchSessionUser } from '../../../../lib/auth';
import { getKnowledgeBase } from '../../../../lib/knowledge-bases';
import { readSessionToken } from '../../../../lib/session';
import styles from '../../../workspace.module.css';
import {
  installExtensionAction,
  removeExtensionAction,
  toggleExtensionAction,
} from '../../extension-actions';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const token = await readSessionToken();
  if (!token) return { title: 'App Extensions' };
  const { id } = await params;
  const access = await getKnowledgeBase(token, id);
  return { title: access.ok ? `App Extensions · ${access.data.name}` : 'App Extensions' };
}

export default async function ExtensionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = await readSessionToken();
  const { id } = await params;
  if (!token) redirect(`/login?next=/knowledge-bases/${id}/extensions`);
  const access = await getKnowledgeBase(token, id);
  if (!access.ok) {
    if (access.status === 404) notFound();
    return <main className={styles.page}>{access.detail}</main>;
  }
  const currentUser = await fetchSessionUser(token);
  const query = await searchParams;
  const canManage = access.data.role === 'owner' || access.data.role === 'manager';
  const result = await listAppExtensions(token, id);
  const installations = result.ok ? result.data : [];
  const grouped = new Map<string, typeof installations>();
  for (const installation of installations) {
    grouped.set(installation.extensionId, [
      ...(grouped.get(installation.extensionId) ?? []),
      installation,
    ]);
  }

  return (
    <KnowledgeBaseShell
      id={id}
      name={access.data.name}
      role={access.data.role}
      active="extensions"
      displayName={currentUser?.displayName}
    >
      <header className={shellStyles.pageHeader}>
        <div>
          <p className={shellStyles.headerKicker}>APP EXTENSIONS · {access.data.name}</p>
          <h1 className={shellStyles.heading}>App Extensions</h1>
          <p className={shellStyles.lede}>
            Pinned packages add sandboxed Renderers to this Knowledge Base. Extensions cannot read
            cookies, the page DOM, your account, or the network; the host passes Revision bytes in.
          </p>
        </div>
      </header>

      {typeof query.error === 'string' ? (
        <p className={shellStyles.errorBanner} role="alert">
          {query.error}
        </p>
      ) : null}
      {!result.ok ? (
        <p className={shellStyles.noticeBanner} role="status">
          {result.detail}
        </p>
      ) : null}

      <div className={shellStyles.sheetStack}>
        {installations.length === 0 ? (
          <section className={shellStyles.sheetCard}>
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Installed packages</h2>
                <span className={shellStyles.countPill}>0</span>
              </div>
            </div>
            <div className={shellStyles.emptyWell}>
              No App Extensions installed yet. Install a package below to render additional file
              formats in this Knowledge Base.
            </div>
          </section>
        ) : (
          <div className={styles.extensionGrid}>
            {[...grouped.entries()].map(([extensionId, versions]) => {
              const current = versions.find((version) => version.enabled) ?? versions[0];
              if (!current) return null;
              return (
                <section className={shellStyles.sheetCard} key={extensionId}>
                  <div className={shellStyles.sheetHeader}>
                    <div className={shellStyles.sheetTitleGroup}>
                      <h2 className={shellStyles.sheetTitle}>{current.name}</h2>
                    </div>
                    <span className={shellStyles.rolePill}>
                      {current.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <p className={styles.panelHint}>
                    {extensionId} · v{current.version} · API {current.apiVersion} ·{' '}
                    {current.publisher}
                  </p>
                  <p className={styles.panelHint}>
                    SHA-256 <code>{current.packageHash.slice(0, 16)}…</code> · source{' '}
                    {current.source}
                  </p>
                  <ul className={styles.plainList}>
                    {current.manifest.renderers.map((renderer) => (
                      <li key={renderer.id}>
                        <strong>{renderer.label}</strong> · {renderer.extensions.join(', ')} ·{' '}
                        {renderer.mediaTypes.join(', ')}
                      </li>
                    ))}
                  </ul>
                  <p className={styles.panelHint}>
                    Permissions: {current.manifest.permissions.join(', ') || 'none'}
                  </p>
                  <div className={styles.extensionVersions}>
                    <h3>Pinned versions</h3>
                    <ul className={styles.plainList}>
                      {versions.map((version) => (
                        <li key={version.id}>
                          <strong>v{version.version}</strong>{' '}
                          <span className={shellStyles.rolePill}>
                            {version.enabled ? 'Enabled' : 'Disabled'}
                          </span>{' '}
                          <code>{version.packageHash.slice(0, 12)}…</code> · {version.source}
                          {canManage ? (
                            <span className={styles.inlineActions}>
                              <form action={toggleExtensionAction}>
                                <input type="hidden" name="knowledgeBaseId" value={id} />
                                <input type="hidden" name="installationId" value={version.id} />
                                <input
                                  type="hidden"
                                  name="enabled"
                                  value={version.enabled ? 'false' : 'true'}
                                />
                                <button className={styles.textButton} type="submit">
                                  {version.enabled ? 'Disable' : 'Enable'}
                                </button>
                              </form>
                              <form action={removeExtensionAction}>
                                <input type="hidden" name="knowledgeBaseId" value={id} />
                                <input type="hidden" name="installationId" value={version.id} />
                                <button className={styles.textButton} type="submit">
                                  Remove
                                </button>
                              </form>
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {canManage ? (
          <section className={shellStyles.sheetCard}>
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Install a package</h2>
              </div>
              <span className={shellStyles.rolePill}>Manager</span>
            </div>
            <form action={installExtensionAction} className={shellStyles.stackForm}>
              <input type="hidden" name="knowledgeBaseId" value={id} />
              <label className={shellStyles.field}>
                <span>Manifest JSON</span>
                <textarea
                  className={shellStyles.textarea}
                  name="manifest"
                  rows={10}
                  required
                  placeholder={`{
  "id": "acme.epub",
  "name": "EPUB Reader",
  "version": "1.0.0",
  "apiVersion": 1,
  "publisher": "Acme",
  "renderers": [{
    "id": "epub",
    "label": "EPUB",
    "extensions": ["epub"],
    "mediaTypes": ["application/epub+zip"],
    "entry": "renderer.js"
  }],
  "marks": [],
  "permissions": ["read-revision", "emit-anchors"]
}`}
                />
              </label>
              <label className={shellStyles.field}>
                <span>Files JSON (path → text)</span>
                <textarea
                  className={shellStyles.textarea}
                  name="files"
                  rows={10}
                  required
                  placeholder={`{"renderer.js": "oln.root.textContent = oln.revision.filename"}`}
                />
              </label>
              <label className={shellStyles.field}>
                <span>Source label</span>
                <input className={shellStyles.input} name="source" placeholder="upload" />
              </label>
              <div>
                <button className={shellStyles.primaryBtn} type="submit">
                  Review and install
                </button>
              </div>
            </form>
          </section>
        ) : null}
      </div>
    </KnowledgeBaseShell>
  );
}
