// Every version of an advised package that a committed lockfile resolves must
// be at or above the first patched version. This reads what actually
// resolved: a manifest range says nothing about the lockfile until an install
// re-resolves it.
//
// Floors come from the Dependabot alerts tracking issue for this repo
// (diagrammo/diagrammo#3393). Add a row when a relock clears another alert.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const FLOORS: Record<string, string> = {
  // Alert 11 (high): parse5 7.0.0 to 8.1.0 mis-pair low surrogates. Both
  // lockfiles reached 7.3.0 through nextra: hast-util-raw 9.1.0 (rehype-raw)
  // and hast-util-from-html 2.0.3 (rehype-katex, rehype-pretty-code).
  // hast-util-raw 9.2 and hast-util-from-html 2.1 take parse5 ^8.
  parse5: '8.1.1',
};

const LOCKFILES = ['pnpm-lock.yaml', 'tests/fixture/pnpm-lock.yaml'];

/** Every version the lockfile's `packages:` keys resolve for `name`. */
function resolvedVersions(lockfile: string, name: string): string[] {
  const key = new RegExp(`^  '?${name}@(\\d+\\.\\d+\\.\\d+)[^:]*'?:`, 'gm');
  return [...new Set([...lockfile.matchAll(key)].map((m) => m[1]))];
}

function atLeast(version: string, floor: string): boolean {
  const a = version.split('.').map(Number);
  const b = floor.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

describe('lockfile advisory floors', () => {
  for (const file of LOCKFILES) {
    const lockfile = readFileSync(resolve(root, file), 'utf8');
    for (const [name, floor] of Object.entries(FLOORS)) {
      it(`${file} resolves ${name} only at or above ${floor}`, () => {
        const below = resolvedVersions(lockfile, name).filter(
          (v) => !atLeast(v, floor)
        );
        expect(below, `${name} versions below ${floor} in ${file}`).toEqual([]);
      });
    }
  }
});
