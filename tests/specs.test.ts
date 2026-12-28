import assert from 'node:assert/strict';
import { test } from 'node:test';
import { specs } from '../src/data/specs.ts';

test('every spec sheet has one value for each size', () => {
  for (const { sheets } of Object.values(specs))
    for (const { sizes, rows, models, height } of sheets) {
      for (const [zone, values] of Object.entries(rows)) assert.equal(values.length, sizes.length, zone);
      if (models) assert.equal(models.length, sizes.length);
      assert.ok(rows.H.every((h) => h === height));
    }
});
