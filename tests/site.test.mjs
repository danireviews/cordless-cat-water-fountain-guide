import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { buildAmazonUrl } from '../src/lib/affiliate.mjs';
import { evaluateFountain, rankFountains } from '../src/lib/hydration.mjs';

const catalog = JSON.parse(await fs.readFile(new URL('../data/catalog.json', import.meta.url), 'utf8'));

test('catalog entries contain verified specs and zero hardcoded affiliate tags', () => {
  assert.ok(catalog.length >= 4);
  for (const unit of catalog) {
    assert.ok(unit.batteryMah >= 4000);
    assert.ok(unit.tankLiters >= 2.0);
    assert.ok(!unit.searchQuery.includes('tag='));
  }
});

test('ranks Feelneedy 3.5L #1 when full stainless tank is required for 3 cats', () => {
  const ranked = rankFountains(catalog, {
    catCount: 3,
    mode: 'sensor',
    requireFullStainless: true,
    bedroomQuiet: true,
  });
  assert.equal(ranked[0].unit.id, 'feelneedy-fn-w19');
  assert.equal(ranked[0].eval.fits, true);
});

test('multi-cat traffic lowers refill interval and battery days realistically', () => {
  const petlibro = catalog.find((u) => u.id === 'petlibro-dockstream-plwf115');
  const oneCat = evaluateFountain(petlibro, { catCount: 1, mode: 'sensor' });
  const fourCats = evaluateFountain(petlibro, { catCount: 4, mode: 'sensor' });
  assert.ok(fourCats.refillDays < oneCat.refillDays);
  assert.ok(fourCats.estBatteryDays < oneCat.estBatteryDays);
});

test('buildAmazonUrl appends tag cleanly', () => {
  assert.equal(
    buildAmazonUrl('Petlibro Dockstream', 'demo-20'),
    'https://www.amazon.com/s?k=Petlibro+Dockstream&tag=demo-20'
  );
});
