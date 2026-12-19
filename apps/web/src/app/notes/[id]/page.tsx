import { AppShell } from '@astryxdesign/core/AppShell';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { NavIcon } from '@astryxdesign/core/NavIcon';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { renderRevision } from '@oln/application';
import {
  type AppExtensionInstallation,
  type RendererContribution,
  type RendererResult,
  supportsRevision,
} from '@oln/domain';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ExtensionRenderer } from '../../../components/ExtensionRenderer';
import { PdfViewerClient } from '../../../components/PdfViewerClient';
import { ReaderSelection } from '../../../components/ReaderSelection';
import { listAnnotations, listMarkTypes } from '../../../lib/annotations';
import { listAppExtensions } from '../../../lib/app-extensions';
import { fetchSessionUser } from '../../../lib/auth';
import { listKnowledgeBases } from '../../../lib/knowledge-bases';
import { fetchRevisionBytes, formatBytes, getNote, listNotes } from '../../../lib/notes';
import { readSessionToken } from '../../../lib/session';
import { trashAssociationAction } from '../../knowledge-bases/lifecycle-actions';
import readerStyles from '../../workspace.module.css';
import { attachNoteAction, replaceNoteAction, updateNoteTitleAction } from '../actions';
import styles from './note.module.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const token = await readSessionToken();
  if (!token) {
    return { title: 'Note' };
  }
  const { id } = await params;
  const note = await getNote(token, id);
  return { title: note.ok ? note.data.title : 'Note' };
}

const statusMessages: Record<string, string> = {
  archive_not_allowed: 'Archives are not accepted.',
  encrypted_pdf: 'Encrypted PDFs are not accepted.',
  empty_file: 'The file is empty.',
  file_too_large: 'The file is larger than 25 MB.',
  invalid_text: 'Text files must be valid UTF-8.',
  mime_mismatch: 'The declared file type does not match this file.',
  malware_detected: 'The malware scan rejected this file.',
  scan_unavailable: 'The malware scanner is unavailable; try again later.',
  signature_mismatch: 'The file contents do not match its extension.',
  unsupported_type: 'This file type is not supported.',
};

export default async function NotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = await readSessionToken();
  const { id } = await params;
  if (!token) {
    redirect(`/login?next=${encodeURIComponent(`/notes/${id}`)}`);
  }
  const query = await searchParams;
  const user = await fetchSessionUser(token);
  if (!user) redirect(`/login?next=${encodeURIComponent(`/notes/${id}`)}`);
  const note = await getNote(token, id);
  if (!note.ok) {
    if (note.status === 404) {
      notFound();
    }
    return (
      <AppShell contentPadding={4}>
        <Text as="p" className={`${styles.notice} ${styles.error}`}>
          {note.detail}
        </Text>
      </AppShell>
    );
  }

  const knowledgeBases = await listKnowledgeBases(token);
  const roles = new Map(
    knowledgeBases.ok
      ? knowledgeBases.data.map((knowledgeBase) => [knowledgeBase.id, knowledgeBase.role])
      : [],
  );
  const canManage = note.data.associations.some((association) => {
    const role = roles.get(association.knowledgeBaseId);
    return role === 'owner' || role === 'manager';
  });
  const managedAssociations = note.data.associations.filter((association) => {
    const role = roles.get(association.knowledgeBaseId);
    return role === 'owner' || role === 'manager';
  });
  const otherKnowledgeBases = knowledgeBases.ok
    ? knowledgeBases.data.filter(
        (knowledgeBase) =>
          !note.data.associations.some(
            (association) => association.knowledgeBaseId === knowledgeBase.id,
          ),
      )
    : [];
  const current = note.data.revisions.find(
    (revision) => revision.id === note.data.currentRevisionId,
  );
  const requestedRevision =
    typeof query.revision === 'string'
      ? note.data.revisions.find((revision) => revision.id === query.revision)
      : undefined;
  const selected = requestedRevision ?? current;
  const assetsAllowed = query.assets === '1';
  let rendered: RendererResult | null = null;
  if (selected?.status === 'ready') {
    if (selected.mediaType === 'application/pdf' || selected.mediaType.startsWith('image/')) {
      rendered = renderRevision({
        filename: selected.originalFilename,
        mediaType: selected.mediaType,
        bytes: new Uint8Array(),
        assetsAllowed,
      });
    } else {
      const bytes = await fetchRevisionBytes(token, note.data.id, selected.id);
      if (bytes.ok) {
        rendered = renderRevision({
          filename: selected.originalFilename,
          mediaType: selected.mediaType,
          bytes: bytes.data,
          assetsAllowed,
        });
      }
    }
  }
  const downloadHref = selected
    ? `/notes/${note.data.id}/revisions/${selected.id}/download`
    : undefined;
  const visibleAssociations = note.data.associations.filter((association) =>
    roles.has(association.knowledgeBaseId),
  );
  const firstAssociation = visibleAssociations[0];
  if (!firstAssociation) {
    notFound();
  }
  const requestedKnowledgeBaseId =
    typeof query.kb === 'string' &&
    visibleAssociations.some((association) => association.knowledgeBaseId === query.kb)
      ? query.kb
      : undefined;
  const contextAssociation =
    visibleAssociations.find(
      (association) => association.knowledgeBaseId === requestedKnowledgeBaseId,
    ) ?? firstAssociation;
  const contextRole = contextAssociation
    ? roles.get(contextAssociation.knowledgeBaseId)
    : undefined;
  const canModerateContext = contextRole === 'owner' || contextRole === 'manager';
  const contextNotes = contextAssociation
    ? await listNotes(token, contextAssociation.knowledgeBaseId)
    : { ok: false as const, detail: '' };
  const backKnowledgeBase = contextAssociation?.knowledgeBaseName ?? 'Knowledge Base';
  const backHref = contextAssociation
    ? `/knowledge-bases/${contextAssociation.knowledgeBaseId}#notes`
    : '/';
  const contextQuery = contextAssociation ? `&kb=${contextAssociation.knowledgeBaseId}` : '';
  const relationsHref = contextAssociation
    ? `/knowledge-bases/${contextAssociation.knowledgeBaseId}/relations?note=${note.data.id}`
    : '/';
  let extensionData: {
    installation: AppExtensionInstallation;
    renderer: RendererContribution;
    bytes: Uint8Array;
  } | null = null;
  if (selected?.status === 'ready' && contextAssociation && query.builtin !== '1') {
    const extensions = await listAppExtensions(token, contextAssociation.knowledgeBaseId);
    if (extensions.ok) {
      for (const installation of extensions.data) {
        if (!installation.enabled) continue;
        const renderer = installation.manifest.renderers.find((item) =>
          supportsRevision(item, selected.originalFilename, selected.mediaType),
        );
        if (!renderer) continue;
        const bytes = await fetchRevisionBytes(token, note.data.id, selected.id);
        if (bytes.ok) extensionData = { installation, renderer, bytes: bytes.data };
        break;
      }
    }
  }
  const previewWarning =
    !extensionData && rendered?.kind === 'html'
      ? rendered.diagnostics.find((diagnostic) => diagnostic.code === 'javascript_disabled')
      : undefined;
  const markTypes = contextAssociation
    ? await listMarkTypes(token, contextAssociation.knowledgeBaseId)
    : { ok: false as const, detail: '' };
  const annotationsResult =
    contextAssociation && selected
      ? await listAnnotations(
          token,
          contextAssociation.knowledgeBaseId,
          note.data.id,
          selected.id === note.data.currentRevisionId ? selected.id : undefined,
        )
      : { ok: true as const, data: [] };
  const annotations = annotationsResult.ok ? annotationsResult.data : [];
  const annotationError =
    typeof query.annotationError === 'string'
      ? query.annotationError
      : annotationsResult.ok
        ? undefined
        : annotationsResult.detail;

  return (
    <AppShell
      contentPadding={0}
      height="fill"
      variant="section"
      sideNav={
        <SideNav
          collapsible
          resizable={{ defaultWidth: 260, minWidth: 220, maxWidth: 360 }}
          header={
            <SideNavHeading
              superheading="NOTE WORKSPACE"
              heading="One Last Note"
              icon={<NavIcon icon={<Icon icon="viewColumns" size="sm" />} />}
              headingHref="/"
            />
          }
          footer={
            <SideNavSection title={contextRole ? `Your role: ${contextRole}` : 'Account'}>
              <SideNavItem label={user.displayName} href="/settings/agent-tokens" />
              <SideNavItem label="All Knowledge Bases" href="/" />
            </SideNavSection>
          }
        >
          <SideNavSection title="This note">
            <SideNavItem
              label="Read"
              href={`?${new URLSearchParams({
                ...(selected ? { revision: selected.id } : {}),
                ...(contextAssociation ? { kb: contextAssociation.knowledgeBaseId } : {}),
              }).toString()}`}
              isSelected
            />
            <SideNavItem
              label="Annotations"
              href="#annotations"
              endContent={<Text type="supporting">{annotations.length}</Text>}
            />
            <SideNavItem
              label="Revisions"
              href="#revisions"
              endContent={<Text type="supporting">{note.data.revisions.length}</Text>}
            />
            <SideNavItem label="Knowledge Bases" href="#collections" />
            {canManage ? <SideNavItem label="Note settings" href="#settings" /> : null}
          </SideNavSection>
          <Divider />
          <SideNavSection title="Current collection">
            <SideNavItem label={backKnowledgeBase} collapsible={{ defaultIsCollapsed: false }}>
              <VStack gap={0.5}>
                {contextNotes.ok ? (
                  contextNotes.data.map((item) => (
                    <SideNavItem
                      key={item.id}
                      label={item.title}
                      href={`/notes/${item.id}?kb=${contextAssociation?.knowledgeBaseId ?? ''}`}
                      isSelected={item.id === note.data.id}
                    />
                  ))
                ) : (
                  <SideNavItem label="Notes unavailable" href={backHref} />
                )}
              </VStack>
            </SideNavItem>
            <SideNavItem label="Relations" href={relationsHref} />
          </SideNavSection>
          <SideNavSection title="Available in">
            {visibleAssociations.map((association) => (
              <SideNavItem
                key={association.id}
                label={association.knowledgeBaseName}
                href={`?${new URLSearchParams({
                  ...(selected ? { revision: selected.id } : {}),
                  kb: association.knowledgeBaseId,
                }).toString()}`}
                isSelected={contextAssociation?.knowledgeBaseId === association.knowledgeBaseId}
                endContent={<Text type="supporting">{roles.get(association.knowledgeBaseId)}</Text>}
              />
            ))}
          </SideNavSection>
        </SideNav>
      }
    >
      <Layout
        height="fill"
        content={
          <LayoutContent padding={6}>
            <VStack className={styles.content} gap={5}>
              <VStack className={styles.header} gap={3}>
                <Text type="label" color="accent">
                  {backKnowledgeBase}
                </Text>
                <HStack hAlign="between" vAlign="start" wrap="wrap" gap={4}>
                  <VStack gap={2}>
                    <Heading level={1} textWrap="balance">
                      {note.data.title}
                    </Heading>
                    <Text color="secondary">
                      {selected ? selected.originalFilename : 'No current Revision is available.'}
                    </Text>
                  </VStack>
                  <HStack gap={2} wrap="wrap">
                    {downloadHref ? (
                      <Button href={downloadHref} label="Download original" variant="secondary" />
                    ) : null}
                    <Button href={relationsHref} label="View relations" variant="ghost" />
                  </HStack>
                </HStack>
                <HStack gap={4} wrap="wrap">
                  <Text type="supporting">
                    Revision {selected?.revisionNumber ?? '—'}
                    {selected?.id === note.data.currentRevisionId ? ' · current' : ''}
                  </Text>
                  {selected ? (
                    <Text type="supporting">{formatBytes(selected.byteSize)}</Text>
                  ) : null}
                  {selected ? <Text type="supporting">{selected.mediaType}</Text> : null}
                  {selected ? <Text type="supporting">{selected.status}</Text> : null}
                </HStack>
                {note.data.source ? (
                  <Text as="p" type="supporting">
                    Captured from{' '}
                    <a
                      href={note.data.source.canonicalUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {note.data.source.siteName ?? new URL(note.data.source.canonicalUrl).hostname}
                    </a>{' '}
                    on {new Date(note.data.source.capturedAt).toLocaleDateString()}
                  </Text>
                ) : null}
              </VStack>

              {typeof query.error === 'string' ? (
                <Text as="p" className={`${styles.notice} ${styles.error}`} role="alert">
                  {query.error}
                </Text>
              ) : null}

              {previewWarning ? (
                <VStack className={styles.notice} gap={2} role="status">
                  <Text as="p">{previewWarning.message}</Text>
                  {downloadHref ? (
                    <a className={readerStyles.textButton} href={downloadHref}>
                      Download original
                    </a>
                  ) : null}
                </VStack>
              ) : null}

              <ReaderSelection
                revisionNumber={selected?.revisionNumber}
                byteSize={selected ? formatBytes(selected.byteSize) : ''}
                downloadHref={downloadHref}
                annotations={annotations}
                knowledgeBaseId={contextAssociation?.knowledgeBaseId}
                noteId={note.data.id}
                revisionId={selected?.status === 'ready' ? selected.id : undefined}
                annotationError={annotationError}
                viewerId={user.id}
                revisionNumbers={
                  new Map(
                    note.data.revisions.map((revision) => [revision.id, revision.revisionNumber]),
                  )
                }
                canModerate={canModerateContext}
                markTypes={markTypes.ok ? markTypes.data : []}
              >
                <HStack className={readerStyles.readerToolbar} wrap="wrap" gap={2}>
                  <HStack className={readerStyles.revisionTabs} wrap="wrap" gap={1}>
                    {note.data.revisions.map((revision) => (
                      <a
                        key={revision.id}
                        className={
                          revision.id === selected?.id
                            ? readerStyles.revisionTabActive
                            : readerStyles.revisionTab
                        }
                        href={`?revision=${revision.id}${contextQuery}`}
                      >
                        Rev {revision.revisionNumber}
                        {revision.id === note.data.currentRevisionId ? ' · current' : ''}
                      </a>
                    ))}
                  </HStack>
                  {rendered?.kind === 'html' || rendered?.kind === 'markdown' ? (
                    <a
                      className={readerStyles.textButton}
                      href={`?revision=${selected?.id ?? ''}&assets=${assetsAllowed ? '0' : '1'}${contextQuery}`}
                    >
                      {assetsAllowed ? 'Block external assets' : 'Load external assets'}
                    </a>
                  ) : null}
                </HStack>

                <VStack gap={0} data-reader-content>
                  {extensionData ? (
                    <ExtensionRenderer
                      installation={extensionData.installation}
                      renderer={extensionData.renderer}
                      bytes={extensionData.bytes}
                      filename={selected?.originalFilename ?? 'original'}
                      mediaType={selected?.mediaType ?? 'application/octet-stream'}
                      downloadHref={downloadHref ?? '#'}
                      builtinHref={`?${new URLSearchParams({
                        ...(selected ? { revision: selected.id } : {}),
                        ...(contextAssociation ? { kb: contextAssociation.knowledgeBaseId } : {}),
                        builtin: '1',
                      }).toString()}`}
                    />
                  ) : !selected ? (
                    <Text as="p" className={readerStyles.notice}>
                      {note.data.revisions.length === 0
                        ? 'This Note has no Revisions yet.'
                        : 'No current Revision is available. Choose a Revision above.'}
                    </Text>
                  ) : selected.status !== 'ready' ? (
                    <Text as="p" className={readerStyles.notice}>
                      <strong>
                        Revision {selected.revisionNumber} is {selected.status}.
                      </strong>{' '}
                      {selected.statusDetail
                        ? (statusMessages[selected.statusDetail] ??
                          'This Revision could not be accepted.')
                        : 'It will be available after processing.'}
                    </Text>
                  ) : rendered?.kind === 'markdown' || rendered?.kind === 'html' ? (
                    // allow-same-origin is deliberate: the annotation selection bridge reads the frame's
                    // document. Keep scripts/forms/popups disabled and sanitize content before rendering.
                    <iframe
                      className={readerStyles.htmlFrame}
                      title={`${note.data.title} rendered content`}
                      sandbox="allow-same-origin allow-top-navigation-by-user-activation"
                      srcDoc={`<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${rendered.contentSecurityPolicy ?? "default-src 'none'"}"><style>body{font-family:system-ui,sans-serif;line-height:1.6;margin:24px;color:#1d1d1b;background:#fff}img{max-width:100%;height:auto}a{color:#1f5c4a}table{border-collapse:collapse}td,th{border:1px solid #ddd;padding:6px 9px;text-align:left}code,pre{font-family:ui-monospace,monospace;background:#f6f5f2}pre{padding:12px;overflow:auto}</style></head><body>${rendered.html ?? ''}</body></html>`}
                    />
                  ) : rendered?.kind === 'text' ? (
                    <pre className={`${readerStyles.readerText} ${readerStyles.readerContent}`}>
                      {rendered.text}
                    </pre>
                  ) : rendered?.kind === 'unsupported' ? (
                    <VStack className={readerStyles.notice} gap={2}>
                      <Text as="p">{rendered.diagnostics[0]?.message}</Text>
                      {downloadHref ? (
                        <a className={readerStyles.textButton} href={downloadHref}>
                          Download original
                        </a>
                      ) : null}
                    </VStack>
                  ) : rendered?.kind === 'pdf' && downloadHref ? (
                    <PdfViewerClient url={downloadHref} title={note.data.title} />
                  ) : rendered?.kind === 'image' && downloadHref ? (
                    <VStack className={readerStyles.imageFrame}>
                      {/* biome-ignore lint/performance/noImgElement: authenticated revision bytes bypass Next image optimization. */}
                      <img src={downloadHref} alt={`Revision ${selected.revisionNumber}`} />
                    </VStack>
                  ) : (
                    <VStack className={readerStyles.notice} gap={2}>
                      <Text as="p">The original could not be loaded.</Text>
                      {downloadHref ? (
                        <a className={readerStyles.textButton} href={downloadHref}>
                          Download original
                        </a>
                      ) : null}{' '}
                      <a
                        className={readerStyles.textButton}
                        href={`?revision=${selected?.id ?? ''}${contextQuery}`}
                      >
                        Retry
                      </a>
                    </VStack>
                  )}
                </VStack>
              </ReaderSelection>

              <Divider />

              <VStack as="section" className={styles.detailSection} id="collections" gap={3}>
                <Heading level={2}>Knowledge Bases</Heading>
                <Text color="secondary">
                  This note is available in {visibleAssociations.length}{' '}
                  {visibleAssociations.length === 1 ? 'collection' : 'collections'}. Annotations
                  remain scoped to the selected Knowledge Base.
                </Text>
                <ul className={styles.list}>
                  {visibleAssociations.map((association) => {
                    const role = roles.get(association.knowledgeBaseId);
                    const canRemove = role === 'owner' || role === 'manager';
                    return (
                      <li key={association.id} className={styles.listRow}>
                        <VStack className={styles.listPrimary} gap={0.5}>
                          <a href={`/knowledge-bases/${association.knowledgeBaseId}#notes`}>
                            <Text weight="semibold">{association.knowledgeBaseName}</Text>
                          </a>
                          <Text type="supporting">Your role: {role}</Text>
                        </VStack>
                        {canRemove ? (
                          <form action={trashAssociationAction} className={styles.rowActions}>
                            <input type="hidden" name="id" value={association.knowledgeBaseId} />
                            <input type="hidden" name="noteId" value={note.data.id} />
                            <Button label="Move to Trash" variant="ghost" size="sm" type="submit" />
                          </form>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                {canManage && otherKnowledgeBases.length > 0 ? (
                  <form action={attachNoteAction} className={styles.form}>
                    <input type="hidden" name="noteId" value={note.data.id} />
                    {managedAssociations.length === 1 ? (
                      <input
                        type="hidden"
                        name="sourceKnowledgeBaseId"
                        value={managedAssociations[0]?.knowledgeBaseId}
                      />
                    ) : (
                      <label className={styles.field}>
                        Share from
                        <select className={styles.input} name="sourceKnowledgeBaseId" required>
                          {managedAssociations.map((association) => (
                            <option key={association.id} value={association.knowledgeBaseId}>
                              {association.knowledgeBaseName}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className={styles.field}>
                      Share with another Knowledge Base
                      <select className={styles.input} name="targetKnowledgeBaseId" required>
                        {otherKnowledgeBases.map((knowledgeBase) => (
                          <option key={knowledgeBase.id} value={knowledgeBase.id}>
                            {knowledgeBase.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <HStack>
                      <Button label="Share Note" type="submit" />
                    </HStack>
                  </form>
                ) : null}
              </VStack>

              <Divider />

              <VStack as="section" className={styles.detailSection} id="revisions" gap={3}>
                <Heading level={2}>Revision history</Heading>
                <Text color="secondary">
                  Every original is preserved. Select a Revision above to read it in the workspace.
                </Text>
                <ul className={styles.list}>
                  {note.data.revisions.map((revision) => (
                    <li key={revision.id} className={styles.listRow}>
                      <VStack className={styles.listPrimary} gap={0.5}>
                        <Text weight="semibold">
                          Revision {revision.revisionNumber}
                          {revision.id === note.data.currentRevisionId ? ' · current' : ''}
                        </Text>
                        <Text type="supporting">
                          {revision.originalFilename} · {formatBytes(revision.byteSize)} ·{' '}
                          {revision.status}
                        </Text>
                        {revision.statusDetail ? (
                          <Text type="supporting" color="accent">
                            {statusMessages[revision.statusDetail] ??
                              'This Revision could not be accepted.'}
                          </Text>
                        ) : null}
                      </VStack>
                      {revision.status === 'ready' ? (
                        <HStack className={styles.rowActions} gap={2}>
                          <Button
                            href={`?revision=${revision.id}${contextQuery}`}
                            label="Open"
                            variant="ghost"
                            size="sm"
                          />
                          <Button
                            href={`/notes/${note.data.id}/revisions/${revision.id}/download`}
                            label="Download"
                            variant="ghost"
                            size="sm"
                          />
                        </HStack>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </VStack>

              {canManage ? (
                <>
                  <Divider />
                  <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
                    <VStack as="section" className={styles.detailSection} id="settings" gap={3}>
                      <Heading level={2}>Note settings</Heading>
                      <Text color="secondary">Rename the note without changing its original.</Text>
                      <form action={updateNoteTitleAction} className={styles.form}>
                        <input type="hidden" name="noteId" value={note.data.id} />
                        <label className={styles.field}>
                          Note title
                          <input
                            className={styles.input}
                            name="title"
                            defaultValue={note.data.title}
                            maxLength={200}
                            required
                          />
                        </label>
                        <HStack>
                          <Button label="Save title" type="submit" />
                        </HStack>
                      </form>
                    </VStack>

                    <VStack as="section" className={styles.detailSection} gap={3}>
                      <Heading level={2}>Replace original</Heading>
                      <Text color="secondary">
                        Upload a new Revision while keeping the existing history available.
                      </Text>
                      <form
                        action={replaceNoteAction}
                        className={styles.form}
                        encType="multipart/form-data"
                      >
                        <input type="hidden" name="noteId" value={note.data.id} />
                        <label className={styles.field}>
                          New original
                          <input
                            className={styles.input}
                            type="file"
                            name="file"
                            required
                            accept=".pdf,.md,.markdown,.txt,.html,.htm,.png,.jpg,.jpeg,.gif,.webp"
                          />
                        </label>
                        <HStack>
                          <Button label="Upload replacement" variant="primary" type="submit" />
                        </HStack>
                      </form>
                    </VStack>
                  </Grid>
                </>
              ) : null}
            </VStack>
          </LayoutContent>
        }
      />
    </AppShell>
  );
}
