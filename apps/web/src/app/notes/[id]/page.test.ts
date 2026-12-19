import type { Note } from '@oln/domain';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchRevisionBytes, getNote, listNotes } from '../../../lib/notes';

vi.stubGlobal('React', React);
const { default: NotePage } = await import('./page');

afterAll(() => {
  vi.unstubAllGlobals();
});

vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('notFound');
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`redirect:${url}`);
  }),
}));

vi.mock('../../../lib/session', () => ({
  readSessionToken: vi.fn(async () => 'session-token'),
}));

vi.mock('../../../lib/auth', () => ({
  fetchSessionUser: vi.fn(async () => ({
    id: 'viewer-1',
    email: 'viewer@example.com',
    displayName: 'Viewer',
    avatarUrl: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  })),
}));

vi.mock('../../../lib/knowledge-bases', () => ({
  listKnowledgeBases: vi.fn(async () => ({
    ok: true,
    data: [
      {
        id: 'kb-1',
        name: 'Research',
        description: null,
        ownerId: 'owner-1',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        role: 'viewer',
      },
    ],
  })),
}));

vi.mock('../../../lib/notes', () => ({
  getNote: vi.fn(),
  listNotes: vi.fn(),
  fetchRevisionBytes: vi.fn(),
  formatBytes: (byteSize: number) => `${byteSize} B`,
}));

vi.mock('../../../lib/annotations', () => ({
  listAnnotations: vi.fn(async () => ({ ok: true, data: [] })),
  listMarkTypes: vi.fn(async () => ({ ok: true, data: [] })),
}));

vi.mock('../../../lib/app-extensions', () => ({
  listAppExtensions: vi.fn(async () => ({ ok: true, data: [] })),
}));

vi.mock('../actions', () => ({
  attachNoteAction: vi.fn(),
  replaceNoteAction: vi.fn(),
  updateNoteTitleAction: vi.fn(),
}));

vi.mock('../../knowledge-bases/lifecycle-actions', () => ({
  trashAssociationAction: vi.fn(),
}));

const shellHtml =
  "<!doctype html><style>main { color: teal; }</style><nav>Menu</nav><main id=\"app\"></main><script>document.getElementById('app').textContent='Report body';</script>";
const titleShellHtml =
  '<html><head><title>Report</title></head><body><header>A</header><main></main><script>mount()</script></body></html>';
const dialogShellHtml =
  '<title>App</title><nav>Menu</nav><main id="app"></main><dialog><button>Close</button><img id="large"></dialog><script>mountApp()</script>';
const staticHtml =
  '<!doctype html><header>Weekly report</header><nav>Menu</nav><main><h1>Report</h1><p>Static report body</p></main><script>window.analytics = true;</script>';
const bodyImageHtml =
  '<main><img src="https://example.com/chart.png" alt="Chart"></main><script>window.analytics = true;</script>';
const warningPrefix = 'This HTML preview may be incomplete';
const warningMessage = `${warningPrefix} because JavaScript is disabled. For a complete preview, try uploading a PDF or static HTML export.`;
const assetModes = [
  ['blocked', undefined],
  ['allowed', '1'],
] as const;
const shellCases = [
  ['issue sample', shellHtml, '<nav>Menu</nav><main></main>'],
  ['nonempty header + title shell', titleShellHtml, 'Report<header>A</header><main></main>'],
  [
    'closed dialog + placeholder image',
    dialogShellHtml,
    'App<nav>Menu</nav><main></main>Close<img />',
  ],
] as const;

const note: Note = {
  id: 'note-1',
  title: 'HTML Note',
  source: null,
  currentRevisionId: 'rev-2',
  createdByUserId: 'owner-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  associations: [
    {
      id: 'assoc-1',
      knowledgeBaseId: 'kb-1',
      knowledgeBaseName: 'Research',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  revisions: [
    {
      id: 'rev-1',
      noteId: 'note-1',
      revisionNumber: 1,
      originalFilename: 'older.html',
      mediaType: 'text/html',
      byteSize: 162,
      contentHash: 'hash-1',
      status: 'ready',
      statusDetail: null,
      uploadedByUserId: 'owner-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      processedAt: '2026-01-01T00:01:00.000Z',
    },
    {
      id: 'rev-2',
      noteId: 'note-1',
      revisionNumber: 2,
      originalFilename: 'example.html',
      mediaType: 'text/html',
      byteSize: 162,
      contentHash: 'hash-2',
      status: 'ready',
      statusDetail: null,
      uploadedByUserId: 'owner-1',
      createdAt: '2026-01-02T00:00:00.000Z',
      processedAt: '2026-01-02T00:01:00.000Z',
    },
  ],
};

let revisionBytes: Record<string, string>;

beforeEach(() => {
  revisionBytes = { 'rev-1': shellHtml, 'rev-2': shellHtml };
  vi.mocked(getNote).mockResolvedValue({ ok: true, data: note });
  vi.mocked(listNotes).mockResolvedValue({ ok: true, data: [] });
  vi.mocked(fetchRevisionBytes).mockImplementation(async (_token, _noteId, revisionId) => ({
    ok: true,
    data: new TextEncoder().encode(revisionBytes[revisionId] ?? ''),
  }));
});

async function renderReader(query: Record<string, string | string[] | undefined> = {}) {
  const tree = await NotePage({
    params: Promise.resolve({ id: note.id }),
    searchParams: Promise.resolve(query),
  });
  return renderToStaticMarkup(tree);
}

function decodeAttribute(value: string): string {
  return value
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
}

function readerFrame(html: string) {
  const tag = html.match(/<iframe[^>]*title="[^"]*rendered content"[^>]*>/)?.[0];
  expect(tag).toBeDefined();
  const source = tag?.match(/\ssrcdoc="([^"]*)"/i)?.[1];
  return { tag: tag ?? '', source: decodeAttribute(source ?? '') };
}

function warningStatus(html: string) {
  const match = [...html.matchAll(/<([a-z]+)[^>]*\brole="status"[^>]*>[\s\S]*?<\/\1>/g)].find(
    (candidate) => candidate[0].includes(warningPrefix),
  );
  expect(match).toBeDefined();
  return { markup: match?.[0] ?? '', index: match?.index ?? -1 };
}

function expectWarningAboveReader(html: string, warning: { markup: string; index: number }) {
  const readerStart = html.search(/<section\b[^>]*aria-label="Reader"/);
  expect(readerStart).toBeGreaterThanOrEqual(0);
  expect(warning.index + warning.markup.length).toBeLessThanOrEqual(readerStart);
  const selectableStart = html.indexOf('data-reader-content');
  expect(selectableStart).toBeGreaterThan(readerStart);
  expect(warning.index + warning.markup.length).toBeLessThan(selectableStart);
}

describe('HTML Reader preview warning', () => {
  it.each(
    shellCases.flatMap(([name, source, body]) =>
      assetModes.map(
        ([mode, assets]) => [`${name} (${mode} assets)`, source, body, assets] as const,
      ),
    ),
  )('explains the JavaScript shell preview for %s', async (_label, source, body, assets) => {
    revisionBytes['rev-2'] = source;
    const html = await renderReader(assets ? { assets } : {});
    const warning = warningStatus(html);

    expectWarningAboveReader(html, warning);
    expect(warning.markup).toContain(warningMessage);
    expect(warning.markup.match(/<a\b/g)).toHaveLength(1);
    expect(warning.markup).toMatch(
      /<a\b[^>]*href="\/notes\/note-1\/revisions\/rev-2\/download"[^>]*>Download original<\/a>/,
    );
    expect(warning.markup.indexOf(warningMessage)).toBeLessThan(
      warning.markup.indexOf('Download original'),
    );

    const frame = readerFrame(html);
    expect(frame.tag).toContain(
      'sandbox="allow-same-origin allow-top-navigation-by-user-activation"',
    );
    expect(frame.tag).not.toContain('allow-scripts');
    expect(frame.source).toContain("script-src 'none'");
    expect(frame.source).toContain(body);
    expect(frame.source).not.toContain('<script');
    expect(frame.source).not.toContain('Report body');
    expect(html).toContain(assets ? 'Block external assets' : 'Load external assets');
    expect(html).toContain('data-reader-content');
  });

  it.each(assetModes)(
    'does not warn for static HTML with an incidental script with assets %s',
    async (_mode, assets) => {
      revisionBytes['rev-2'] = staticHtml;
      const html = await renderReader(assets ? { assets } : {});

      expect(html).not.toContain(warningPrefix);
      const frame = readerFrame(html);
      expect(frame.tag).toContain(
        'sandbox="allow-same-origin allow-top-navigation-by-user-activation"',
      );
      expect(frame.tag).not.toContain('allow-scripts');
      expect(frame.source).toContain("script-src 'none'");
      expect(frame.source).toContain('<h1>Report</h1><p>Static report body</p>');
      expect(frame.source).not.toContain('<script');
      expect(frame.source).not.toContain('analytics');
      expect(html).toContain(assets ? 'Block external assets' : 'Load external assets');
    },
  );

  it.each(assetModes)(
    'does not warn for a real external body image with assets %s',
    async (_mode, assets) => {
      revisionBytes['rev-2'] = bodyImageHtml;
      const html = await renderReader(assets ? { assets } : {});

      expect(html).not.toContain(warningPrefix);
      const frame = readerFrame(html);
      expect(frame.source).toContain('alt="Chart"');
      expect(frame.source).not.toContain('<script');
      expect(frame.source).not.toContain('analytics');
    },
  );

  it('points the adjacent warning download at the selected older Revision', async () => {
    revisionBytes['rev-1'] = shellHtml;
    revisionBytes['rev-2'] = staticHtml;
    const html = await renderReader({ revision: 'rev-1' });
    const warning = warningStatus(html);

    expectWarningAboveReader(html, warning);
    expect(warning.markup).toContain(warningMessage);
    expect(warning.markup.match(/<a\b/g)).toHaveLength(1);
    expect(warning.markup).toMatch(
      /<a\b[^>]*href="\/notes\/note-1\/revisions\/rev-1\/download"[^>]*>Download original<\/a>/,
    );
    expect(warning.markup).not.toContain('/notes/note-1/revisions/rev-2/download');
    const frame = readerFrame(html);
    expect(frame.source).toContain('<nav>Menu</nav><main></main>');
    expect(frame.source).not.toContain('Static report body');
  });
});
