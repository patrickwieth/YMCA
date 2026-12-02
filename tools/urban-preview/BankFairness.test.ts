import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateCity, validateCity, type CityAsset } from './CityGenerator.js';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));

test('small Urban maps retain real residential quarters instead of two industrial islands', () => {
  for (const players of [2, 3, 4]) for (let seed = 0; seed < 32; seed++) {
    const p = generateCity(seed, players, catalog);
    for (const bank of [0, 1]) {
      const homes = p.objects.filter(o => o.entrance && o.district === 'residential' &&
        !o.asset.startsWith('soviet-civic-') && o.asset !== 'soviet-district-bank' && +(o.v >= p.river) === bank);
      assert(homes.length >= 8, `${players}P/${seed}: bank ${bank} lost its housing`);
      assert(p.subBlocks.filter(z => z.use === 'housing' && +(z.top >= p.river) === bank).length >= 2);
    }
    const rows = p.rows.filter(v => v >= 12 && v <= p.river - 3);
    assert(rows.length >= 3, 'A connected intermediate street must subdivide the old giant bank block');
    for (let i = 1; i < rows.length; i++) assert(rows[i] - rows[i - 1] <= 11);
    for (const [u, v] of p.starts) for (const o of p.objects.filter(o => o.entrance))
      assert(o.u + o.width <= u - 4 || o.u > u + 4 || o.v + o.height <= v - 4 || o.v > v + 4,
        'Additional housing must not consume reserved player build land');
    validateCity(p);
  }
});

test('ordinary housing blocks do not automatically receive another civic compound', () => {
  for (const players of [4, 8, 12, 16]) for (let seed = 0; seed < 16; seed++) {
    const p = generateCity(seed, players, catalog);
    for (const [index, b] of p.blocks.entries()) {
      if (b.district !== 'residential' || b.form !== 'perimeter' || p.services.some(s => {
        const o = p.objects[s.objectIndex]; return o.u >= b.left && o.u < b.right && o.v >= b.top && o.v < b.bottom;
      })) continue;
      assert(!p.subBlocks.some(z => z.blockIndex === index && z.use === 'civic'));
    }
  }
});

test('river banks have corresponding districts, approach streets, civic sites and income objectives', () => {
  for (let players = 2; players <= 16; players++) for (let seed = 0; seed < 32; seed++) {
    const p = generateCity(seed, players, catalog);
    validateCity(p);
    for (const b of p.blocks.filter(b => b.top < p.river)) {
      // Interior street coordinates pair around size/2. The existing outer
      // approaches are at 6 and size-7, so their exterior half-open plots pair
      // around (size-1)/2 instead. Keep checking both sets, not skipping farms.
      const shift=b.bottom<=6 ? 0 : 1;
      if(!shift) assert.equal(b.district,'village');
      const counterpart = p.blocks.find(c => c.left === b.left && c.right === b.right &&
        c.top === p.size - b.bottom + shift && c.bottom === p.size - b.top + shift);
      assert(counterpart, `Missing paired block ${players}P/${seed}`);
      assert.equal(counterpart.district, b.district);
      assert.equal(counterpart.form, b.form);
    }
    for (const street of p.streets.filter(s => s.axis === 'u' && s.tier !== 'approach' && s.fixed < p.river))
      assert(p.streets.some(s => s.axis === 'u' && s.fixed === p.size - street.fixed &&
        s.start === street.start && s.end === street.end && s.tier === street.tier));
    const serviceCounts = [0, 1].map(bank => p.services.filter(s => (p.objects[s.objectIndex].v < p.river ? 0 : 1) === bank).length);
    assert.deepEqual(serviceCounts, players <= 8 ? [1, 1] : [2, 2]);
    const squares = [0, 1].map(bank => p.blocks.filter(b => b.form === 'civic-square' && (b.top < p.river ? 0 : 1) === bank).length);
    assert.equal(squares[0], squares[1], 'Small maps may lack room for a square, but never on only one bank');
    for (const bank of [0, 1]) {
      const count=Math.max(2,bank===0?Math.ceil(players/2):Math.floor(players/2));
      for (const [i,ids] of [['soviet-oil-pumpjack', 'soviet-oil-pumpjack-yard'], ['soviet-compact-refinery', 'soviet-refinery-powerhouse', 'urban-refinery-plant']].entries())
        assert.equal(p.objects.filter(o => ids.includes(o.asset) && (o.v < p.river ? 0 : 1) === bank).length, i===0?Math.ceil(count/2):Math.floor(count/2));
    }
    if (!(players % 2)) for (let i = 0; i < players / 2; i++) {
      const a = p.starts[i], b = p.starts[i + players / 2];
      assert.equal(a[0], b[0]);
      for (const crossing of p.crossings) {
        const distance = ([u,v]: number[]) => Math.abs(u-crossing) + Math.abs(v-p.river);
        assert(Math.abs(distance(a)-distance(b)) <= 1, 'Comparable geometric bridge approach distances');
      }
    }
  }
});
