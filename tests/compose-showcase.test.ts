import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(
  new URL('../scripts/compose-showcase.mjs', import.meta.url)
);

// The composed page is built by MDX, where inline HTML is JSX: React throws on a
// `style` string and the Pages deploy fails (diagrammo/diagrammo#3139).
describe('compose-showcase', () => {
  let dir: string;
  let page: string;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'compose-showcase-'));
    const intro = join(dir, 'intro.md');
    const target = join(dir, 'page.mdx');
    writeFileSync(
      intro,
      [
        '## <svg width="18" style="vertical-align:-3px"><path d="M2 12h20"/></svg> A live link',
        '',
        `<span style='margin-left: 4px; -webkit-user-select: none; --x:1;'>hi</span>`,
        '',
        'Write `<b style="color:red">` in your own page.',
        '',
        '```html',
        '<i style="color:red">kept</i>',
        '```',
        '',
        // A longer fence holds shorter ones, as live-links.md writes them.
        '````md',
        '```',
        '<i style="color:red">nested</i>',
        '```',
        '````',
        '',
        '- item',
        '',
        '  ```html',
        '  <i style="color:red">indented</i>',
        '  ```',
        '',
        '~~~html',
        '<i style="color:red">tilde</i>',
        '~~~',
        '',
        'Or ``<b style="color:red">`` with two ticks.',
        '',
        `<i style="background:url(data:image/png;base64,AA);content:';'">semi</i>`,
      ].join('\n')
    );
    writeFileSync(target, '---\ntitle: x\n---\n');
    // The script fetches the chart-types page; answer it without a network.
    const stub =
      'data:text/javascript,globalThis.fetch=async()=>new Response("")';
    execFileSync(process.execPath, ['--import', stub, SCRIPT, target], {
      env: { ...process.env, LIVE_LINK_SRC: intro },
    });
    page = readFileSync(target, 'utf8');
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('turns a style string on a tag into a JSX object', () => {
    expect(page).toContain(
      '<svg width="18" style={{"verticalAlign":"-3px"}}><path'
    );
    expect(page).toContain(
      '<span style={{"marginLeft":"4px","WebkitUserSelect":"none","--x":"1"}}>'
    );
  });

  it('leaves code spans and fences as written', () => {
    expect(page).toContain('`<b style="color:red">`');
    expect(page).toContain('<i style="color:red">kept</i>');
    expect(page).toContain('<i style="color:red">nested</i>');
    expect(page).toContain('<i style="color:red">indented</i>');
    expect(page).toContain('<i style="color:red">tilde</i>');
    expect(page).toContain('``<b style="color:red">``');
  });

  it('keeps a semicolon that is part of a value', () => {
    expect(page).toContain(
      `<i style={{"background":"url(data:image/png;base64,AA)","content":"';'"}}>`
    );
  });
});
