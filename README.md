# nextra-dgmo

Render [DGMO](https://diagrammo.app) diagrams from ` ```dgmo ` fenced code blocks in your [Nextra](https://nextra.site) site at build time. Powered by [`@diagrammo/dgmo`](https://www.npmjs.com/package/@diagrammo/dgmo) and the framework-agnostic [`remark-dgmo`](https://www.npmjs.com/package/remark-dgmo) core. Zero client JavaScript by default (one tiny re-binder fires on route change).

📖 **Setup guide:** [diagrammo.app/embed#nextra](https://diagrammo.app/embed#nextra) · 🔭 **Live showcase:** [every chart type rendered through nextra-dgmo](https://diagrammo.github.io/nextra-dgmo/) — every block is in showcase mode, so hovering a diagram reveals its copy / open-in-editor footer.

Every diagram is rendered twice at build time (light + dark palettes) and follows Nextra's color-mode toggle through a shipped, `.dark`-rewritten stylesheet.

<p align="center">
  <a href="https://diagrammo.app"><img src="https://diagrammo.app/readme/sequence.gif" alt="A DGMO diagram authored as plain text" width="100%"></a>
  <br>
  <em>Write a fenced <code>dgmo</code> block — it renders to SVG at build time.</em>
</p>

## Chart types & visual authoring

One small plain-text language, **50+ chart types** — flowcharts, sequence, state, class, ER, C4, org charts, gantt, maps, mind maps, and the full bar/line/pie/area/sankey family. Browse every type with live examples in the **[language reference](https://diagrammo.app/reference)**.

Prefer to author visually? Draft diagrams in the **[Diagrammo desktop app](https://diagrammo.app/app)** or the **[online editor](https://online.diagrammo.app)** — live preview, autocomplete, optional vim keybindings, 7 themeable palettes, and one-click PNG/SVG export — then paste the `dgmo` block into your docs. More at **[diagrammo.app](https://diagrammo.app)**.

## Install

```bash
pnpm add nextra-dgmo @diagrammo/dgmo
```

`@diagrammo/dgmo`, `nextra`, `next`, and `react` are peer dependencies. Node 20.6+.

## ⚠️ Turbopack caveat (read first)

Nextra wires DGMO in through `next.config.mjs`, and `withDgmo` injects the `remark-dgmo` plugin as a **function-valued** MDX option. Turbopack cannot serialize function-valued remark plugins, so:

- **Production builds:** use Webpack — `next build` (Nextra 4's default). Do **not** pass `--turbopack` to `next build`.
- **Dev:** run `next dev` **without** `--turbopack`.

The build/SSG path that actually emits the inline SVG is unaffected — this is purely about how the plugin is passed to the compiler, and Webpack handles it fine. If your `package.json` scripts were scaffolded with `--turbopack`, drop that flag.

## Quick start

Two small edits to your Nextra site.

### 1. `next.config.mjs` — wire the remark plugin

```js
import nextra from 'nextra';
import { withDgmo } from 'nextra-dgmo/config';

const withNextra = nextra(
  withDgmo(
    {/* your existing nextra options, if any */},
    { dgmo: { palette: 'slate' } }
  )
);

export default withNextra({/* your next config */});
```

`withDgmo()` augments your Nextra config's `mdxOptions.remarkPlugins` with `remark-dgmo` and defaults `mdx: true` on it so blocks render as MDX-safe `mdxJsxFlowElement` nodes. Idempotent. Unlike Fumadocs, Nextra nests the remark pipeline under `mdxOptions`, so `withDgmo` injects one level deeper — you don't have to know that; just pass your Nextra options object through it. If you already have your own remark plugins:

```js
const withNextra = nextra(
  withDgmo({ mdxOptions: { remarkPlugins: [myOtherPlugin] } })
);
```

`remark-dgmo` is prepended so it runs before any downstream remark plugin.

### 2. `app/layout.tsx` — mount the client component

```tsx
import './global.css';
import { DgmoClient } from 'nextra-dgmo/client';
import type { ReactNode } from 'react';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <DgmoClient />
      </body>
    </html>
  );
}
```

`<DgmoClient />` is a no-render Client Component that does two things:

1. Runs `bindDgmo()` on initial mount and on every soft route change — Next's app router doesn't refire `DOMContentLoaded` semantics on client-side navigation, so without this you'd lose viewBox tightening and showcase-mode copy buttons after the first SPA transition.
2. Side-effect-imports the shipped `nextra-dgmo/client.css` so Next's CSS pipeline picks it up automatically. The stylesheet is generated from `remark-dgmo/client.css` at build time with `[data-theme="dark"]` rewritten to `html.dark` — the attribute Nextra's `next-themes` default uses. No manual `@import` required.

That's the whole integration.

### Passing remark-dgmo options

```js
const withNextra = nextra(
  withDgmo({}, { dgmo: { palette: 'catppuccin', colorMode: 'auto' } })
);
```

The second argument forwards anything in `remark-dgmo`'s option surface (palette, theme, colorMode, mode, className, etc.).

## Options

The second argument to `withDgmo` is `{ dgmo: DgmoOptions }`. Common keys:

| Option      | Type                            | Default  | Effect                                                                        |
| ----------- | ------------------------------- | -------- | ----------------------------------------------------------------------------- |
| `palette`   | palette name                    | `slate`  | Which of the 7 built-in palettes to render with.                              |
| `theme`     | theme name                      | —        | Named theme preset (overrides individual palette/colorMode where it applies). |
| `colorMode` | `'auto' \| 'light' \| 'dark'`   | `'auto'` | `auto` dual-renders light + dark and toggles via the host's `.dark` class.    |
| `mode`      | render mode                     | —        | Passthrough to `@diagrammo/dgmo`'s render mode.                               |
| `showcase`  | boolean (per-block info string) | `false`  | Renders the source alongside the diagram with a copy-to-clipboard button.     |

Per-block overrides live on the fence info string (see below); the `withDgmo` `dgmo` option sets the site-wide defaults.

## Configure (manual)

If `withDgmo` doesn't fit (dynamic remark plugin loading, you need to inspect the wiring), do it by hand — remember Nextra's remark slot lives under `mdxOptions`:

```js
import nextra from 'nextra';
import remarkDgmo from 'nextra-dgmo/remark';

const withNextra = nextra({
  mdxOptions: {
    remarkPlugins: [[remarkDgmo, { mdx: true }]],
  },
});

export default withNextra({});
```

The `mdx: true` option is required — Nextra always routes content through `@mdx-js/mdx`, which rejects the raw `html` mdast nodes `remark-dgmo` emits by default.

## Use

Drop a fenced block with the language `dgmo` into any `.md`/`.mdx` file in your Nextra content tree.

````markdown
```dgmo
sequence
Client -POST /login-> API
API -validate-> Auth
Auth -JWT-> API
API -200 OK-> Client
```
````

## Per-block overrides

Append options to the fence info string. Tokens are space-separated; values may be quoted.

````markdown
```dgmo showcase title="Login flow" palette=catppuccin colorMode=light
sequence
A -> B
```
````

See the [`remark-dgmo` README](https://github.com/diagrammo/remark-dgmo) for the full option matrix.

## <img src="https://diagrammo.app/icons/live-link.svg" width="20" height="20" alt=""> Live links: when a diagram changes after you build

A **live link** is the address of a diagram you show on the web. It always draws your latest version. The [Diagrammo app](https://diagrammo.app) marks it with an amber globe <img src="https://diagrammo.app/icons/live-link.svg" width="14" height="14" alt="amber globe">. Put the link in a live-link fence and your page draws the diagram as its author last saved it — each time your site builds. A free Diagrammo account turns a share into a live link that follows your edits.

**Get the link in the app** ([see where in the app](https://diagrammo.app/docs/live-links/#getting-the-link)) — either route copies it to your clipboard:

- Open the diagram and press **Share** on the left rail (or **⌘E** / **Ctrl+E**), then **Show on the web** → **Show**.
- Or right-click the diagram in the file list and choose **Show on the web and copy link**.

To copy it again later, open the diagram and press the lit amber globe on the left rail.

**Paste it into a `dgmo` fence**, on a line of its own:

````markdown
```dgmo
https://online.diagrammo.app/d/dgm_01M3PG3DQ6S89W7ZFM5Z06J1CD
```
````

Once you know the id, `live-link dgm_01M3PG3DQ6S89W7ZFM5Z06J1CD` inside the fence does the same job.

The build fetches it, renders it like any other block, and writes what it fetched to `.dgmo/references/<id>.json` — **commit that directory.** It is what keeps your build reproducible and independent of our uptime.

If the diagram changes after your last build, the page **notices** by default: readers get a small link to the live version. Re-drawing it in the browser instead means shipping the renderer, so it takes two steps that are really one decision.

```js
// next.config.mjs
const withNextra = nextra(
  withDgmo({}, { dgmo: { liveLink: { refresh: 'render' } } })
);
```

```tsx
// app/layout.tsx — beside <DgmoClient />
import { DgmoRenderClient } from 'nextra-dgmo/client-render';
```

Set the option without mounting the component and your build says so, once, naming both. Next emits the renderer as its own chunk, fetched only when a diagram has actually changed.

⚠️ If your site sets a Content-Security-Policy it must allow `connect-src https://api.diagrammo.app`, or the baked diagram renders and simply never updates.

## Folding in the page

`fold: true` lets readers collapse and expand a foldable diagram in the page. It is off by default; a site that does not turn it on ships exactly what it did before. It takes two steps that are really one decision.

```js
// next.config.mjs
const withNextra = nextra(withDgmo({}, { dgmo: { fold: true } }));
```

```tsx
// app/layout.tsx — beside <DgmoClient />
import { DgmoFoldClient } from 'nextra-dgmo/client-fold';
```

Set the option without mounting the component and your build says so, once. With fold off, a folded thing still shows its collapse bar but no toggle looks clickable.

Cost: the fold script loads dgmo's renderer on first fold, so readers who never fold download none of it, but the bundler emits the renderer's chunks into the build output. Measured on astro-dgmo's fixture 2026-11-07: about 2 KB more eager JS gzipped, 197 JS chunks instead of 3.

## How CSS is delivered

`nextra-dgmo/client.css` is the shipped stylesheet. It's the same three visibility rules + sizing + showcase chrome as upstream `remark-dgmo/client.css`, but the dark-mode selector is rewritten from `[data-theme="dark"]` to `html.dark` — the attribute Nextra's `next-themes` integration uses by default.

It's auto-imported by `<DgmoClient />` via a side-effect `import 'nextra-dgmo/client.css'`. Next's CSS pipeline picks the import up from the Client Component module and extracts it into the page bundle. If you prefer to manage the import yourself, drop in the manual config path above and `@import 'nextra-dgmo/client.css'` from your `app/global.css` instead.

## Custom color-mode selector

If you've configured `next-themes` with a non-default attribute (e.g. `attribute="data-theme"`), the shipped CSS won't match. Two options:

1. Switch back to the default (Nextra's preset expects `html.dark`).
2. Skip `<DgmoClient />`'s auto-import and instead `@import 'remark-dgmo/client.css'` directly in `app/global.css` (keys on `[data-theme="dark"]`), then override your theme's dark-mode rules to match.

See the "Custom color-mode selector" section in the [`remark-dgmo` README](https://github.com/diagrammo/remark-dgmo) for the underlying selectors.

## How it works

1. `withDgmo` prepends `remark-dgmo` (with `mdx: true`) to your Nextra config's `mdxOptions.remarkPlugins`. Nextra's MDX build pipeline runs the plugin during compilation.
2. For each fenced `dgmo` block, `remark-dgmo` calls `render()` from `@diagrammo/dgmo` once per theme (under default `colorMode: 'auto'`) and replaces the block with an `mdxJsxFlowElement` carrying the rendered SVG wrappers via `dangerouslySetInnerHTML`.
3. The shipped CSS, side-effect-imported by `<DgmoClient />`, gates the wrappers' visibility on `html.dark`. Toggling Nextra's theme switcher flips the class, which flips visibility.
4. The `<DgmoClient />` Client Component subscribes to `usePathname()` and re-runs `bindDgmo()` on every soft navigation. The function tightens each diagram's `viewBox` to content bounds and wires showcase-mode copy buttons.

All rendering happens at build time. The browser ships only inline SVG + the small CSS rules + a ~1.5 KB `bindDgmo` payload. This wrapper reuses the `remark-dgmo` core shared with the Astro, Docusaurus, and Fumadocs integrations.

## License

MIT
