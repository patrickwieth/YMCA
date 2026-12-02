import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generateCity, validateCity, cells, key, roadAt, type CityAsset } from './CityGenerator.js';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));

test('sub-blocks partition every urban block and preserve connected pedestrian networks for 2–16 players', () => {
  let mixed = 0, campuses = 0;
  for (let players = 2; players <= 16; players++) for (const seed of [0, 1, 7, 42, 0xffffffff]) {
    const plan = generateCity(seed, players, catalog);
    validateCity(plan);
    assert.deepEqual(plan, generateCity(seed, players, catalog));
    const walks = new Set(plan.walkways.map(p => key(...p)));
    const occupied = new Set([...plan.objects.filter(o => !o.waterDecoration).flatMap(cells), ...plan.trees.map(t => [t.u, t.v])].map(p => key(p[0], p[1])));
    const visited = new Set<string>();
    const queue = plan.walkways.filter(([u, v]) => roadAt(plan, u, v));
    for (let i = 0; i < queue.length; i++) {
      const [u, v] = queue[i], k = key(u, v);
      if (visited.has(k)) continue;
      assert(!occupied.has(k), 'Paths must be physically free, not just painted');
      visited.add(k);
      for (const next of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]] as [number, number][])
        if (walks.has(key(...next)) && !visited.has(key(...next))) queue.push(next);
    }
    assert.equal(visited.size, walks.size, 'Every painted route must connect to an actual street');
    for (const [index, block] of plan.blocks.entries()) {
      const zones = plan.subBlocks.filter(z => z.blockIndex === index);
      if (block.district === 'village') { assert.equal(zones.length, 0); continue; }
      const area = (block.right - block.left) * (block.bottom - block.top);
      assert.equal(zones.reduce((sum, z) => sum + (z.right - z.left) * (z.bottom - z.top), 0), area);
      const housing = zones.find(z => z.use === 'housing');
      if (housing && zones.some(z => z.use === 'park') && zones.some(z => z.use === 'civic')) {
        mixed++;
        if (block.form === 'perimeter') {
          const share = (housing.right - housing.left) * (housing.bottom - housing.top) / area;
          assert(share >= .35 && share <= .65, 'Mixed blocks allocate roughly half to housing, not arbitrary leftover lots');
        }
      }
      for (const z of zones.filter(z => z.use === 'park')) {
        const inZone = (u: number, v: number) => u >= z.left && u < z.right && v >= z.top && v < z.bottom;
        assert(!plan.objects.some(o => o.entrance && cells(o).some(([u, v]) => inZone(u, v))));
        const features = plan.objects.filter(o => catalog.find(a => a.id === o.asset)?.category.startsWith('courtyard') && inZone(o.u, o.v));
        assert(features.length <= Math.max(1, Math.min(3, Math.floor((z.right-z.left)*(z.bottom-z.top)/8))));
        assert.equal(new Set(features.map(f => f.asset)).size, features.length, 'Different independent devices, not repeated dioramas');
        for (const f of features) assert.equal(f.width * f.height, 1, 'Park equipment must not carry a whole fenced ground island');
        assert(plan.walkways.some(([u, v]) => inZone(u, v)));
        for (const f of features) assert(f.access && visited.has(key(...f.access)), 'A landscape entrance needs a real connected path');
      }
      campuses += zones.filter(z => z.use === 'civic').length;
    }
    assert(!plan.objects.some(o => o.asset === 'urban-court-service-yard-wall'));
    for (const service of plan.services) {
      const o = plan.objects[service.objectIndex];
      const z = plan.subBlocks.find(z => z.use === 'civic' && o.u >= z.left && o.u < z.right && o.v >= z.top && o.v < z.bottom)!;
      assert(z, 'Emergency services own a civic parcel');
      assert.equal(plan.objects.filter(other => other.entrance && other.u >= z.left && other.u < z.right && other.v >= z.top && other.v < z.bottom).length, 1,
        'Do not insert unrelated huts/institutions into a fire/police forecourt');
      for (const [u, v] of [...cells(o), ...service.driveway]) assert(u >= z.left && u < z.right && v >= z.top && v < z.bottom);
    }
  }
  assert(mixed > 100 && campuses > 100);
});

test('invalid land-use partitions are rejected, not silently rendered', () => {
  const plan = generateCity(1, 8, catalog);
  const zone = plan.subBlocks[0];
  assert.throws(() => validateCity({ ...plan, subBlocks: [...plan.subBlocks, zone] }), /Overlapping sub-blocks/);
  assert.throws(() => validateCity({ ...plan, subBlocks: plan.subBlocks.slice(1) }), /Unassigned urban land use/);
});
