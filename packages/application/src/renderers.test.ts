import { describe, expect, it } from 'vitest';
import { renderRevision } from './renderers';

const bytes = (value: string) => new TextEncoder().encode(value);

describe('built-in renderers', () => {
  it('renders GFM Markdown and strips raw HTML and scripts', () => {
    const result = renderRevision({
      filename: 'note.md',
      mediaType: 'text/markdown',
      bytes: bytes(
        '# Title\n\n- [x] done\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))',
      ),
    });

    expect(result.kind).toBe('markdown');
    expect(result.html).toContain('<table>');
    expect(result.html).toContain('type="checkbox"');
    expect(result.html).not.toContain('<script');
    expect(result.html).not.toContain('href="javascript:');
  });

  it('sanitizes HTML and blocks external assets until opted in', () => {
    const source = bytes(
      '<h1 style="color:red">Safe</h1><script>alert(1)</script><form><input></form><iframe src="https://x"></iframe><img src="https://tracker.example/x.png" onerror="alert(1)"><a href="javascript:alert(1)">x</a>',
    );
    const blocked = renderRevision({
      filename: 'note.html',
      mediaType: 'text/html',
      bytes: source,
    });
    const allowed = renderRevision({
      filename: 'note.html',
      mediaType: 'text/html',
      bytes: source,
      assetsAllowed: true,
    });

    expect(blocked.kind).toBe('html');
    expect(blocked.html).toContain('<h1>Safe</h1>');
    expect(blocked.html).not.toContain('<script');
    expect(blocked.html).not.toContain('<input');
    expect(blocked.html).not.toContain('<form');
    expect(blocked.html).not.toContain('<iframe');
    expect(blocked.html).not.toContain('onerror');
    expect(blocked.html).not.toContain('javascript:');
    expect(blocked.html).not.toContain('tracker.example');
    expect(allowed.html).toContain('tracker.example');
    expect(blocked.contentSecurityPolicy).toContain("img-src 'self' data:;");
    expect(allowed.contentSecurityPolicy).toContain('https:');
  });

  const shellHtml =
    "<!doctype html><style>main { color: teal; }</style><nav>Menu</nav><main id=\"app\"></main><script>document.getElementById('app').textContent='Report body';</script>";
  const headerShellHtml =
    '<!doctype html><header>Site header</header><nav>Menu</nav><main id="app"></main><script>mountApp();</script>';
  const titleShellHtml =
    '<html><head><title>Report</title></head><body><header>A</header><main></main><script>mount()</script></body></html>';
  const moduleShellHtml = '<main id="app"></main><script type="module">mount()</script>';
  const dialogShellHtml =
    '<title>App</title><nav>Menu</nav><main id="app"></main><dialog><button>Close</button><img id="large"></dialog><script>mountApp()</script>';
  const scriptInDialogHtml = '<dialog><script>mount()</script></dialog><main></main>';
  const staticHtml =
    '<!doctype html><header>Weekly report</header><nav>Menu</nav><main><h1>Report</h1><p>Report body</p></main><script>window.analytics = true;</script>';

  it.each([
    ['navigation', shellHtml, '<nav>Menu</nav><main></main>'],
    ['header/nav', headerShellHtml, '<header>Site header</header><nav>Menu</nav><main></main>'],
    ['title/header', titleShellHtml, 'Report<header>A</header><main></main>'],
    ['module', moduleShellHtml, '<main></main>'],
    [
      'closed dialog and placeholder image',
      dialogShellHtml,
      'App<nav>Menu</nav><main></main>Close<img />',
    ],
    ['script inside a closed dialog', scriptInDialogHtml, '<main></main>'],
  ] as const)(
    'warns when sanitizing a JavaScript-rendered %s HTML shell leaves no meaningful body content',
    (_name, source, sanitized) => {
      for (const assetsAllowed of [false, true]) {
        const original = bytes(source);
        const result = renderRevision({
          filename: 'example.html',
          mediaType: 'text/html',
          bytes: original,
          assetsAllowed,
        });

        expect(result.kind).toBe('html');
        expect(result.html).toContain(sanitized);
        expect(result.html).not.toContain('<script');
        expect(result.html).not.toContain('Report body');
        expect(result.diagnostics).toEqual([
          expect.objectContaining({ code: 'javascript_disabled' }),
        ]);
        expect(result.diagnostics[0]?.message).toBe(
          'This HTML preview may be incomplete because JavaScript is disabled. For a complete preview, try uploading a PDF or static HTML export.',
        );
        expect(result.selectable).toBe(true);
        expect(result.contentSecurityPolicy).toContain("script-src 'none'");
        expect(result.assetPolicy).toBe(assetsAllowed ? 'allowed' : 'blocked');
        expect(Array.from(original)).toEqual(Array.from(bytes(source)));
      }
    },
  );

  it.each([false, true])(
    'warns for a shell whose body is only whitespace entities (assetsAllowed=%s)',
    (assetsAllowed) => {
      const result = renderRevision({
        filename: 'whitespace.html',
        mediaType: 'text/html',
        bytes: bytes('<main>&nbsp;&#160;&#xa0; </main><script>mount()</script>'),
        assetsAllowed,
      });

      expect(result.html).toBe('<main>\u00a0\u00a0\u00a0 </main>');
      expect(result.diagnostics).toEqual([
        expect.objectContaining({ code: 'javascript_disabled' }),
      ]);
    },
  );

  it.each([
    [
      'a script-like title attribute',
      '<nav title="<script>">Page</nav><main></main>',
      '<nav title="&lt;script&gt;">Page</nav><main></main>',
    ],
    [
      'an open dialog with real content',
      '<dialog open><p>Visible dialog</p></dialog><script>mount()</script>',
      '<p>Visible dialog</p>',
    ],
    [
      'body content following a closed dialog',
      '<dialog><p>Closed dialog</p></dialog><main><p>After dialog</p></main><script>mount()</script>',
      '<p>Closed dialog</p><main><p>After dialog</p></main>',
    ],
    [
      'JSON-LD metadata',
      '<script type="application/ld+json">{"@context":"https://schema.org"}</script><main></main>',
      '<main></main>',
    ],
    [
      'a JSON data block',
      '<script type="application/json">{"app":true}</script><main></main>',
      '<main></main>',
    ],
    [
      'a script inside an HTML comment',
      '<main>Commented script</main><!-- <script>mount()</script> -->',
      '<main>Commented script</main>',
    ],
    [
      'annotation markup and escaped script text',
      '<main><mark>Annotated</mark> &lt;script&gt;</main>',
      '<main><mark>Annotated</mark> &lt;script&gt;</main>',
    ],
  ] as const)('does not warn for %s in either asset mode', (_name, source, sanitized) => {
    for (const assetsAllowed of [false, true]) {
      const result = renderRevision({
        filename: 'metadata.html',
        mediaType: 'text/html',
        bytes: bytes(source),
        assetsAllowed,
      });

      expect(result.kind).toBe('html');
      expect(result.html).toBe(sanitized);
      expect(result.diagnostics).toEqual([]);
      expect(result.selectable).toBe(true);
      expect(result.assetPolicy).toBe(assetsAllowed ? 'allowed' : 'blocked');
    }
  });

  it.each([false, true])(
    'counts genuine body images as meaningful content but not chrome or placeholder images (assetsAllowed=%s)',
    (assetsAllowed) => {
      const body = renderRevision({
        filename: 'chart.html',
        mediaType: 'text/html',
        bytes: bytes(
          '<header><img src="https://example.com/logo.png"></header><main><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Chart"></main><script>mount()</script>',
        ),
        assetsAllowed,
      });
      const chromeOnly = renderRevision({
        filename: 'logo.html',
        mediaType: 'text/html',
        bytes: bytes(
          '<header><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Logo"></header><main></main><script>mount()</script>',
        ),
        assetsAllowed,
      });
      const placeholders = renderRevision({
        filename: 'placeholder.html',
        mediaType: 'text/html',
        bytes: bytes(
          '<main><img alt="No src"><img src="   " alt="Blank src"></main><script>mount()</script>',
        ),
        assetsAllowed,
      });

      expect(body.html).toContain('alt="Chart"');
      expect(body.diagnostics).toEqual([]);
      expect(chromeOnly.html).toContain('alt="Logo"');
      expect(chromeOnly.diagnostics).toEqual([
        expect.objectContaining({ code: 'javascript_disabled' }),
      ]);
      expect(placeholders.html).toContain('alt="No src"');
      expect(placeholders.html).toContain('alt="Blank src"');
      expect(placeholders.diagnostics).toEqual([
        expect.objectContaining({ code: 'javascript_disabled' }),
      ]);
    },
  );

  it.each([false, true])(
    'does not warn for static HTML with meaningful body content and an incidental script (assetsAllowed=%s)',
    (assetsAllowed) => {
      const result = renderRevision({
        filename: 'report.html',
        mediaType: 'text/html',
        bytes: bytes(staticHtml),
        assetsAllowed,
      });

      expect(result.kind).toBe('html');
      expect(result.html).toBe(
        '<header>Weekly report</header><nav>Menu</nav><main><h1>Report</h1><p>Report body</p></main>',
      );
      expect(result.text).toContain('Report body');
      expect(result.diagnostics).toEqual([]);
      expect(result.selectable).toBe(true);
      expect(result.contentSecurityPolicy).toContain("script-src 'none'");
      expect(result.assetPolicy).toBe(assetsAllowed ? 'allowed' : 'blocked');
    },
  );

  it('describes PDF and image revisions without inlining bytes', () => {
    expect(
      renderRevision({ filename: 'note.pdf', mediaType: 'application/pdf', bytes: bytes('%PDF') }),
    ).toMatchObject({ kind: 'pdf', selectable: true });
    expect(
      renderRevision({ filename: 'photo.png', mediaType: 'image/png', bytes: bytes('png') }),
    ).toMatchObject({ kind: 'image', selectable: false });
  });

  it('returns a safe diagnostic for unsupported types', () => {
    const result = renderRevision({
      filename: 'data.bin',
      mediaType: 'application/zip',
      bytes: bytes('zip'),
    });
    expect(result.kind).toBe('unsupported');
    expect(result.diagnostics[0]?.code).toBe('unsupported_renderer');
  });
});
