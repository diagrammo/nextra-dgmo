/**
 * The opt-in half of folding in the page: lets a reader collapse and expand a
 * diagram that the author marked foldable.
 *
 * Mount it once, next to `<DgmoClient />`, and only if you also set
 * `fold: true` in `next.config.mjs` — the two halves are one decision:
 *
 * ```tsx
 * import { DgmoClient } from 'nextra-dgmo/client';
 * import { DgmoFoldClient } from 'nextra-dgmo/client-fold';
 *
 * <body>
 *   <DgmoClient />
 *   <DgmoFoldClient />
 *   {children}
 * </body>
 * ```
 *
 * Same shape as `DgmoRenderClient`, for the same reasons: a second component
 * keeps the fold code out of `nextra-dgmo/client`, so a site that never opts
 * in ships nothing fold-related; and the import sits inside the component
 * because `remark-dgmo/client-fold.js` exports nothing, so a bare side-effect
 * import may be deleted by a bundler honouring `sideEffects`.
 */
'use client';

import { useEffect } from 'react';

export function DgmoFoldClient(): null {
  useEffect(() => {
    // Registers one document-level click listener; no dependencies, so it
    // runs once rather than on every navigation.
    void import('remark-dgmo/client-fold.js');
  }, []);

  return null;
}

export default DgmoFoldClient;
