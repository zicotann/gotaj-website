import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, clearBasket, getItems, removeItem, subscribe } from '../src/scripts/basket.ts';
import { quoteHref } from '../src/data/site.ts';
import { pageHref } from '../src/i18n/format.ts';

test('one selection holds distinct formers and keeps subscribers in sync', () => {
  const counts: number[] = [];
  const unsubscribe = subscribe(items => counts.push(items.length));
  for (const id of ['examination', 'surgical', 'electrical', 'surgical']) addItem({ id });
  assert.deepEqual(getItems().map(i => i.id), ['examination', 'surgical', 'electrical']);
  removeItem('surgical');
  assert.deepEqual(getItems().map(i => i.id), ['examination', 'electrical']);
  clearBasket();
  unsubscribe();
  assert.deepEqual(counts, [0, 1, 2, 3, 2, 0]);
});

test('quote links go to the dedicated form and preserve the current language', () => {
  const path = (href: string) => pageHref(href, '/ms');
  for (const page of ['/', '/contact', '/formers', '/results']) {
    assert.equal(quoteHref({ page, path }), '/ms/rfq/');
  }
  assert.equal(quoteHref({ page: '/rfq', path }), '#request');
});
