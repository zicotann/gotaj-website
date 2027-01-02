import test from 'node:test';
import assert from 'node:assert/strict';
import { countryOptions } from '../src/data/countries.ts';

test('the quote form sends the English country name from every language', () => {
  const values = (language: string) => countryOptions(language).map(c => c.value).sort();
  assert.deepEqual(values('de'), values('en'));
  const us = countryOptions('de').find(c => c.value === 'United States');
  assert.equal(us?.name, 'Vereinigte Staaten');
  assert.ok(countryOptions('en').every(c => c.value === c.name));
});
