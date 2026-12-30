import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// The four shared screen widths, described in src/styles/global.css.
const shared = [1100, 900, 720, 480];
// Where the arrows beside the "Four things" list would run off the screen.
const exceptions = ['src/components/Features.astro: max-width 1340px'];

test('layouts only change at the shared screen widths', () => {
  const found: string[] = [];
  for (const entry of readdirSync('src', { recursive: true, withFileTypes: true })) {
    const file = join(entry.parentPath, entry.name);
    // the staging editor is a separate tool with its own layout
    if (!entry.isFile() || !/\.(astro|css|ts)$/.test(file) || file.startsWith(join('src', 'editor'))) continue;

    for (const [, query] of readFileSync(file, 'utf8').matchAll(/(?:@media|matchMedia\()([^{;]*)/g)) {
      for (const [, side, px] of query.matchAll(/(min|max)-width:\s*([\d.]+)px/g)) {
        const width = Number(px) - (side === 'min' ? 1 : 0);
        if (!shared.includes(width)) found.push(`${file}: ${side}-width ${px}px`);
      }
    }
  }
  assert.deepEqual(found, exceptions);
});
