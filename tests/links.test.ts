import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageHref } from '../src/i18n/format.ts';

test('page links end in a slash, so Netlify does not redirect them', () => {
  assert.equal(pageHref('/'), '/');
  assert.equal(pageHref('/formers'), '/formers/');
  assert.equal(pageHref('/formers/'), '/formers/');
  assert.equal(pageHref('/formers#rework'), '/formers/#rework');
  assert.equal(pageHref('/results/coating-wear', '/ms'), '/ms/results/coating-wear/');
  assert.equal(pageHref('/', '/ms'), '/ms/');
});
