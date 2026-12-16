#!/usr/bin/env node
// Compose the GitHub Pages showcase page.
//
// Fetches dgmo-content's live-links.md and all-chart-types.md and splices them
// beneath the target fixture page's existing frontmatter — reusing the page's
// layout and `nextra-dgmo/client.css` wiring untouched. CI-only: the rewritten
// page is built and deployed but never committed.
//
// Usage: node scripts/compose-showcase.mjs <fixture-page-path>
import { readFileSync, writeFileSync } from 'node:fs';

const BASE =
  'https://raw.githubusercontent.com/diagrammo/dgmo-content/main/examples';
const RAW = `${BASE}/all-chart-types.md`;
// Top billing: a live link is the one thing this integration does that a
// screenshot in a docs folder cannot, so it leads the page.
const INTRO_RAW = `${BASE}/docs/live-links.md`;

const pagePath = process.argv[2];
if (!pagePath) {
  console.error('usage: compose-showcase.mjs <fixture-page-path>');
  process.exit(1);
}

const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`fetch ${url} failed: ${res.status} ${res.statusText}`);
    process.exit(1);
  }
  return res.text();
};

// LIVE_LINK_SRC=<path> composes the intro from a local file instead of the
// network — how this page is checked before the dgmo-content change is pushed.
const [intro, showcase] = await Promise.all([
  process.env.LIVE_LINK_SRC
    ? readFileSync(process.env.LIVE_LINK_SRC, 'utf8')
    : get(INTRO_RAW),
  get(RAW),
]);

// MDX reads inline HTML in `.mdx` as JSX, and React throws on a `style` string,
// so each one in a tag becomes the object form. Code fences and code spans are
// left as written: a reader sees those.
const camel = (prop) =>
  prop.startsWith('--')
    ? prop
    : prop
        .toLowerCase()
        .replace(/^-ms-/, 'ms-')
        .replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const styleObject = (css) =>
  Object.fromEntries(
    // A `;` inside quotes or `url(…)` does not end a declaration.
    (css.match(/(?:"[^"]*"|'[^']*'|\([^)]*\)|[^;])+/g) ?? [])
      .map((decl) => decl.split(/:(.*)/s))
      .filter(([, value]) => value?.trim())
      .map(([prop, value]) => [camel(prop.trim()), value.trim()])
  );
// Group 1 is code: a backtick fence, a tilde fence, or a code span. A fence
// closes on its own marker at that length or longer, so a ```` block may hold
// ``` lines; an unclosed one runs to the end. Anything else matched is a tag.
const CODE_OR_TAG =
  /(^[ \t]*(`{3,})[^`\n]*$[\s\S]*?(?:^[ \t]*\2`*[ \t]*$|(?![\s\S]))|^[ \t]*(~{3,}).*$[\s\S]*?(?:^[ \t]*\3~*[ \t]*$|(?![\s\S]))|(`+)[^\n]*?\4)|<[a-zA-Z][^<>]*>/gm;
const jsxStyles = (markdown) =>
  markdown.replace(
    CODE_OR_TAG,
    (match, code) =>
      code ??
      match.replace(
        /\sstyle=(?:"([^"]*)"|'([^']*)')/g,
        (_, double, single) =>
          ` style={${JSON.stringify(styleObject(double ?? single))}}`
      )
  );

const page = readFileSync(pagePath, 'utf8');
const fm = page.match(/^---\n[\s\S]*?\n---\n/);
if (!fm) {
  console.error(`no frontmatter block found in ${pagePath}`);
  process.exit(1);
}

// Drop the source H1 — the page frontmatter title already serves as heading.
// Force every ```dgmo fence into showcase mode so the deployed gallery actually
// demonstrates the hover-reveal footer (source + copy + open-in-editor). The
// upstream fences are bare `dgmo` (diagram mode), which ships no footer at all.
let body = showcase
  .replace(/^#[^\n]*\n/, '')
  .replace(/^```dgmo$/gm, '```dgmo showcase');

// Strip HTML comments (`<!-- … -->`). Nextra compiles `.mdx` content with the
// MDX (JSX) parser, which rejects the `<!` sequence as a malformed tag
// ("Unexpected character `!` before name"). The upstream all-chart-types.md
// uses one such comment as an inline annotation; it renders to nothing anyway.
// Every other `<`/`{` in the upstream lives inside a ```dgmo fence, which MDX
// treats as opaque, so no further sanitizing is needed.
body = body.replace(/<!--[\s\S]*?-->/g, '');

// The live-link section keeps its fences in diagram mode on purpose. It is the
// one diagram on the page whose source is deliberately not on the page, so a
// showcase footer offering "view source" would undercut what it demonstrates.
// Same MDX guard for the intro: it is a shared file in dgmo-content, and one
// HTML comment added there later would otherwise break this build and no other.
const head = intro.replace(/<!--[\s\S]*?-->/g, '').trim();

writeFileSync(pagePath, `${fm[0]}\n${jsxStyles(`${head}\n\n${body}`)}`);
console.log(
  `composed ${head.length} bytes of live-link intro + ${body.length} bytes of showcase into ${pagePath}`
);
