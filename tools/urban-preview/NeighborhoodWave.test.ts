import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { collapseWave } from './NeighborhoodWave.js';
import { generateCity, randomSource, validateCity, type CityAsset } from './CityGenerator.js';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));

test('wave propagation applies constraints in both directions', () => {
  const result = collapseWave([2, 2, 1], [
    { a: 0, b: 1, supports: [1, 2] }, { a: 1, b: 2, supports: [0, 1] },
  ], randomSource(42));
  assert.deepEqual(result.choices, [1, 1, 0]);
  assert(result.propagations >= 2);
});

test('contradictory collapse backtracks instead of dropping a constraint', () => {
  const edges = [{ a: 0, b: 1, supports: [1, 2] }, { a: 1, b: 2, supports: [1, 2] }, { a: 0, b: 2, supports: [2, 3] }];
  const result = collapseWave([2, 2, 2], edges, () => 0);
  assert.deepEqual(result.choices, [1, 1, 1]);
  assert(result.backtracks > 0);
  for (const e of edges) assert(e.supports[result.choices[e.a]] & (1 << result.choices[e.b]));
  assert.throws(() => collapseWave([2, 2, 2], edges, () => 0, [], 1), /budget/);
});

test('unsatisfiable waves fail explicitly and seeded output is reproducible', () => {
  const edges = [{ a: 0, b: 1, supports: [2, 1] }, { a: 1, b: 2, supports: [2, 1] }, { a: 0, b: 2, supports: [2, 1] }];
  assert.throws(() => collapseWave([2, 2, 2], edges, randomSource(1)), /Contradictory/);
  assert.throws(() => collapseWave([31], [], randomSource(1)), /domain/);
  assert.deepEqual(collapseWave([3, 3], [], randomSource(42)), collapseWave([3, 3], [], randomSource(42)));
});

test('chosen house-to-court connections become usable frontage parcels', () => {
  let occupied = 0;
  for (const players of [4, 8, 12, 16]) for (const seed of [1, 7, 42]) {
    const p = generateCity(seed, players, catalog);
    for (const parcel of p.parcels.filter(q => q.street.startsWith('garden-front:'))) {
      assert(p.subBlocks.some(z => z.blockIndex === parcel.blockIndex && z.use === 'park' &&
        (parcel.mirrored ? parcel.u + parcel.width === z.left && parcel.v >= z.top && parcel.v + parcel.height <= z.bottom :
          parcel.v + parcel.height === z.top && parcel.u >= z.left && parcel.u + parcel.width <= z.right)));
      if (p.objects.some(o => o.entrance && o.u === parcel.u && o.v === parcel.v)) occupied++;
    }
  }
  assert(occupied > 0, 'Court connections must produce buildings, not just unused plan metadata');
});

test('actual city planning collapses connected block domains before buildings', () => {
  let connections = 0, propagated = 0, compact = 0;
  for (const players of [4, 8, 12, 16]) for (const seed of [1, 7, 42]) {
    const p = generateCity(seed, players, catalog);
    validateCity(p);
    assert(p.neighborhoodWave);
    assert.deepEqual(p, generateCity(seed, players, catalog));
    connections += p.neighborhoodWave.connections;
    propagated += p.neighborhoodWave.propagations;
    const dense = p.neighborhoodWave.blocks.filter(b => b.compact).map(b => p.blocks[b.blockIndex]);
    compact += dense.length;
    for (const a of dense) for (const b of dense) if (a !== b) {
      const adjacent = ((a.right + 1 === b.left || b.right + 1 === a.left) && Math.max(a.top, b.top) < Math.min(a.bottom, b.bottom)) ||
        ((a.bottom + 1 === b.top || b.bottom + 1 === a.top) && Math.max(a.left, b.left) < Math.min(a.right, b.right));
      assert(!adjacent, 'Dense court blocks need an open-space neighbour, not an unconstrained random template');
    }
  }
  assert(connections > 20 && propagated > 0 && compact > 0, 'Runtime must use the solver, not merely ship its source');
});
