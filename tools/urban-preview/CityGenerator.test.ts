import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generateCity, validateCity, roadAt, waterAt, districtForAsset, riverCenterAt, urbanRiverReach, cityPoint, cells, buildingFootprint, type CityAsset, type CityObject } from './CityGenerator.js';
import { urbanAccessProbes } from './UrbanAccessProbes.js';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));
for (const players of [8, 12] as const) {
  test(`${players} players: 64 seeds have connected starts, doors, resources and disjoint footprints`, () => {
    const used = new Set<string>();
    const layouts = new Set<string>();
    for (let seed = 0; seed < 64; seed++) {
      const plan = generateCity(seed, players, catalog);
      const stats = validateCity(plan);
      assert.equal(plan.starts.length, players);
      assert.equal(plan.resources.length, players * 25);
      assert.equal(plan.objects.filter(o => o.asset === 'soviet-district-bank').length, players === 8 ? 2 : 4);
      assert.equal(plan.objects.filter(o => ['soviet-oil-pumpjack', 'soviet-oil-pumpjack-yard'].includes(o.asset)).length, 2);
      assert.equal(plan.objects.filter(o => ['soviet-compact-refinery', 'soviet-refinery-powerhouse'].includes(o.asset)).length, 2);
      assert.equal(plan.industrialCenters.length, 2);
      assert(stats.buildings > 100);
      assert(plan.objects.some(o => o.mirrored));
      for (const house of plan.objects.filter(o => o.entrance)) for (const [u, v] of cells(house))
        assert(Math.abs(v - riverCenterAt(plan, u)) >= 3, 'Foundations need clearance from the rendered natural shoreline');
      plan.objects.filter(o => o.entrance).forEach(o => used.add(o.asset));
      layouts.add(JSON.stringify([plan.columns, plan.rows, plan.objects]));
      assert.deepEqual(plan, generateCity(seed, players, catalog));
    }
    assert.equal(layouts.size, 64);
    for (const asset of catalog.filter(a => ['building', 'building-group'].includes(a.category))) assert(used.has(asset.id), `Unused building: ${asset.id}`);
  });
}
test('each reviewed city uses every source building family, not merely the union of many seeds', () => {
  const structures = catalog.filter(a => ['building', 'building-group'].includes(a.category));
  assert(structures.length >= 70, 'Original and newly supplied building families must remain available');
  for (const players of [8, 9, 12, 16]) for (let seed = 0; seed < 64; seed++) {
    const plan = generateCity(seed, players, catalog);
    for (const asset of structures)
      assert(plan.objects.some(o => o.asset === asset.id && o.entrance), `${players}P seed ${seed}: unused family ${asset.id}`);
    for (const id of ['city-shop-block', 'soviet-village-shop', 'wooden-utility-hall']) {
      const community = plan.objects.filter(o => o.asset === id);
      assert(community.length <= (players <= 8 ? 1 : 2), 'Community buildings must not replace most village houses');
      assert(community.every(o => o.district === 'village'));
    }
    for (const object of plan.objects.filter(o => /warehouse|workshop|factory/.test(o.asset)))
      assert.equal(object.district, 'industrial');
  }
});

test('new yards face inward and dense core wings preserve planned courtyard access', () => {
  const expansion = new Set<string>(JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/source-cuts-batch12.json', import.meta.url), 'utf8')).map((a: { id: string }) => a.id));
  let innerWings = 0;
  for (const players of [8, 12, 16]) for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, players, catalog);
    const original = generateCity(seed, players, catalog.filter(a => !expansion.has(a.id)));
    for (const old of original.blocks.filter(b => b.district === 'residential'))
      assert(plan.blocks.some(b => b.district === 'residential' && b.left === old.left && b.right === old.right && b.top === old.top && b.bottom === old.bottom), 'Industrial annexes must not consume housing blocks');
    for (const object of plan.objects.filter(o => o.asset.startsWith('soviet-courtyard-apartments-'))) {
      const parcel = plan.parcels.find(p => p.u === object.u && p.v === object.v)!;
      assert(parcel);
      const block = plan.blocks[parcel.blockIndex];
      assert(parcel.street.startsWith('court:') || (object.mirrored ? object.u === block.left : object.v === block.top));
    }
    for (const parcel of plan.parcels.filter(p => p.street.startsWith('court:'))) {
      const block = plan.blocks[parcel.blockIndex];
      assert.equal(block.form, 'perimeter');
      assert(parcel.u >= block.left + 4 && parcel.u + parcel.width <= block.right - 4);
      assert(parcel.v >= block.top + 4 && parcel.v + parcel.height <= block.bottom - 4);
      if (plan.objects.some(o => o.entrance && o.u === parcel.u && o.v === parcel.v)) innerWings++;
    }
    validateCity(plan);
  }
  assert(innerWings > 0, 'Planned inner wings must actually be usable');
});

test('supplied urban landscape sites fill courts without blocking protected circulation', () => {
  const sites = catalog.filter(a => a.category === 'courtyard');
  assert.equal(sites.length, 7);
  for (const [seed, players] of [[1, 8], [42, 12], [7, 12], [13, 16]]) {
    const plan = generateCity(seed, players, catalog);
    const walkways = new Set(plan.walkways.map(p => p.join(',')));
    for (const asset of sites) {
      const placed = plan.objects.filter(o => o.asset === asset.id);
      assert(placed.length > 0, `Unused landscape source ${asset.id}`);
      for (const object of placed) {
        assert(!object.entrance, 'Landscape sites are not new garrisons');
        assert.notEqual(object.district, 'village');
        assert.deepEqual([object.width, object.height], object.mirrored ? [...asset.site_size!].reverse() : asset.site_size);
        assert(plan.blocks.some(b => b.district !== 'village' && object.u >= b.left && object.v >= b.top && object.u + object.width <= b.right && object.v + object.height <= b.bottom));
        for (const point of cells(object)) assert(!walkways.has(point.join(',')), 'Source fences must not cover a shared access lane');
      }
    }
    validateCity(plan);
  }
});

test('every core block cell is occupied or assigned to a real access lane', () => {
  for (const players of [8, 12, 16]) for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, players, catalog);
    const assigned = new Set([
      ...plan.objects.flatMap(cells), ...plan.walkways,
      ...plan.trees.map(t => [t.u, t.v]),
      ...plan.services.flatMap(s => [...s.driveway, ...s.roadConnection]),
    ].map(p => p.join(',')));
    for (const block of plan.blocks.filter(b => b.district !== 'village'))
      for (let u = block.left; u < block.right; u++) for (let v = block.top; v < block.bottom; v++)
        assert(assigned.has(`${u},${v}`), `${players}P seed ${seed}: anonymous paved hole at ${u},${v}`);
    for (const site of plan.objects.filter(o => o.access))
      assert(plan.walkways.some(p => p[0] === site.access![0] && p[1] === site.access![1]));
    const solid = new Set([
      ...plan.objects.flatMap(cells), ...plan.trees.map(t => [t.u, t.v]),
      ...plan.services.flatMap(s => s.driveway),
    ].map(p => p.join(',')));
    for (const block of plan.blocks.filter(b => b.district !== 'village'))
      for (let u = block.left; u <= block.right - 3; u++) for (let v = block.top; v <= block.bottom - 3; v++) {
        let hasUse = false;
        for (let x = u; x < u + 3; x++) for (let y = v; y < v + 3; y++)
          if (solid.has(`${x},${y}`)) hasUse = true;
        assert(hasUse, `${players}P seed ${seed}: a broad empty square must not be relabeled as an alley`);
      }
    validateCity(plan);
  }
});

test('shared courtyard access keeps reviewed core parcels densely occupied', () => {
  for (const [seed, players] of [[1, 8], [42, 12], [7, 12]]) {
    const plan = generateCity(seed, players, catalog);
    const occupiedPlots = plan.parcels.filter(p => plan.objects.some(o => o.entrance && o.u === p.u && o.v === p.v));
    assert(occupiedPlots.length / plan.parcels.length >= .9, `${players}P seed ${seed}: door paths must not hollow out the planned street walls`);
    validateCity(plan);
  }
});

test('residential street frontages use original families, not repeated two-building palettes', () => {
  let reviewedFrontages = 0;
  for (const players of [8, 12, 16]) for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, players, catalog);
    for (const block of plan.blocks.filter(b => b.district === 'residential')) {
      for (const v of [block.top, block.bottom - 2]) {
        const frontage = plan.objects.filter(o => o.entrance && !o.mirrored &&
          o.v === v && o.u >= block.left && o.u + o.width <= block.right &&
          !o.asset.startsWith('soviet-civic-') && o.asset !== 'soviet-district-bank')
          .sort((a, b) => a.u - b.u);
        if (frontage.length < 3) continue;
        reviewedFrontages++;
        assert(new Set(frontage.map(o => o.asset)).size >= 3, 'A street frontage must not collapse to two source families');
        for (let i = 1; i < frontage.length; i++)
          assert.notEqual(frontage[i].asset, frontage[i - 1].asset, 'Adjacent facades must not repeat the same source family');
      }
    }
  }
  assert(reviewedFrontages > 100, 'Exercise actual populated frontages, not empty blocks');
});
test('street hierarchy, civic gardens and winter groves keep routes and forecourts clear', () => {
  for (const players of [8, 12, 16]) for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, players, catalog);
    validateCity(plan);
    assert(plan.streets.some(s => s.tier === 'local' && s.end - s.start < plan.size - 12));
    assert.equal(plan.blocks.filter(b => b.district === 'industrial').length, 4, 'Two objective campuses and two planned fringe annexes, not radius-based expansion');
    assert.equal(plan.blocks.filter(b => b.form === 'civic-square').length, players <= 8 ? 1 : 2);
    assert(plan.blocks.some(b => b.form === 'open-land'));
    assert(plan.trees.length > 10);
    for (const crossing of plan.crossings)
      assert(plan.streets.some(s => s.axis === 'v' && s.fixed === crossing && s.tier === 'arterial'));
    const access = new Set([...plan.walkways, ...plan.services.flatMap(s => [...s.driveway, ...s.roadConnection])].map(p => p.join(',')));
    for (const tree of plan.trees) {
      assert(!access.has(`${tree.u},${tree.v}`));
      assert(!roadAt(plan, tree.u, tree.v));
      assert(tree.variant === 0 || tree.variant === 1);
    }
  }
});
test('ended local streets produce joined courts, not invisible road grids', () => {
  let joined = 0;
  for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, 12, catalog);
    for (const block of plan.blocks.filter(b => b.district === 'residential')) {
      if (plan.rows.some(v => v > block.top && v < block.bottom)) joined++;
      for (let u = block.left; u < block.right; u++) for (let v = block.top; v < block.bottom; v++)
        assert(!roadAt(plan, u, v), 'No occupied district block may cover an actual road segment');
    }
  }
  assert(joined > 0, 'Exercise nonuniform joined blocks');
});
test('village entrance facades face a nearby actual lane', () => {
  const families = new Set(catalog.filter(a => districtForAsset(a.id) === 'village' && !['wooden-utility-hall', 'soviet-village-shop'].includes(a.id)).map(a => a.id));
  let checked = 0;
  for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, 12, catalog);
    for (const o of plan.objects.filter(o => o.entrance && o.district === 'village' && families.has(o.asset))) {
      checked++;
      const [u, v] = o.entrance!;
      assert(roadAt(plan, u, v) || roadAt(plan, u + (o.mirrored ? 1 : 0), v + (o.mirrored ? 0 : 1)), 'Avoid recurring paths around the backs of village houses');
    }
  }
  assert(checked > 100);
});
test('automatic city sizes support every player count, including odd teams', () => {
  for (let players = 2; players <= 16; players++) for (let seed = 0; seed < 8; seed++) {
    const plan = generateCity(seed, players, catalog);
    validateCity(plan);
    assert.equal(plan.starts.length, players);
    assert.equal(new Set(plan.starts.map(point => point.join(','))).size, players);
    assert.equal(plan.resources.length, players * 25);
    assert(plan.size + 8 <= 256 && plan.size * 2 + 16 <= 256);
    assert.equal(plan.services.filter(site => site.role === 'police').length, players <= 8 ? 1 : 2);
  }
  for (const count of [0, 1, 17, 2.5, NaN]) assert.throws(() => generateCity(1, count, catalog));
});
test('police and fire stations are guaranteed, correctly faced and have protected two-wide driveways', () => {
  const facings = new Set<string>();
  for (const players of [8, 12] as const) for (let seed = 0; seed < 32; seed++) for (const role of ['fire', 'police'] as const) {
    const plan = generateCity(seed, players, catalog);
    const sites = plan.services.filter(site => site.role === role);
    assert.equal(sites.length, players === 8 ? 1 : 2);
    assert.equal(plan.objects.filter(o => o.civicRole === role).length, sites.length, 'No additional stations from the random landmark pool');
    const occupied = new Set(plan.objects.flatMap(o => cells(o).map(p => p.join(','))));
    for (const site of sites) {
      const depot = plan.objects[site.objectIndex];
      const asset = catalog.find(a => a.id === depot.asset)!;
      facings.add(`${depot.asset}:${depot.mirrored}`);
      const facesU = asset.frontage === 'u' ? !depot.mirrored : depot.mirrored;
      assert.deepEqual(depot.entrance, facesU ? [depot.u + 2, depot.v + 1] : [depot.u + 1, depot.v + 2]);
      assert.equal(new Set(site.driveway.map(([u]) => u)).size, 2);
      assert.equal(new Set(site.driveway.map(([, v]) => v)).size, 2);
      for (const point of [...site.driveway, ...site.roadConnection]) assert(!occupied.has(point.join(',')), 'Neither parked cars nor civic furniture may obstruct the forecourt');
    }
    if (players === 12) {
      assert(plan.objects[sites[0].objectIndex].v < plan.river);
      assert(plan.objects[sites[1].objectIndex].v > plan.river);
    }
  }
  assert.equal(facings.size, 4, 'Both source facades and both reflections are exercised');
});
test('user-identified police source receives its quota; genuinely missing art stays explicit', () => {
  assert.equal(catalog.find(a => a.civicRole === 'police')?.id, 'soviet-civic-police-station');
  const absent = generateCity(42, 12, catalog.filter(a => a.civicRole !== 'police'));
  assert.deepEqual(absent.missingServiceArt, ['police']);
  assert.equal(absent.services.filter(s => s.role === 'police').length, 0);
  for (const players of [8, 12] as const) {
    const plan = generateCity(42, players, catalog);
    validateCity(plan);
    assert.deepEqual(plan.missingServiceArt, []);
    assert.equal(plan.services.filter(s => s.role === 'police').length, players === 8 ? 1 : 2);
  }
});
test('emergency access validation rejects a blocked forecourt', () => {
  const plan = generateCity(1, 8, catalog);
  const [u, v] = plan.services[0].driveway[0];
  plan.objects.push({ asset: 'test-obstruction', u, v, width: 1, height: 1, mirrored: false, district: 'residential' });
  assert.throws(() => validateCity(plan), /Blocked emergency driveway/);
});
test('district-first parcels reserve waterfront courts and determine the reinforced reach', () => {
  const reaches = new Set<string>();
  let courts = 0;
  for (const players of [2, 8, 12, 16]) for (let seed = 0; seed < 32; seed++) {
    const plan = generateCity(seed, players, catalog);
    const town = plan.blocks.filter(b => b.district !== 'village');
    assert.deepEqual(plan.riverReach, [Math.min(...town.map(b => b.left - 1), ...plan.crossings.map(u => u - 1)), Math.max(...town.map(b => b.right), ...plan.crossings.map(u => u + 1))]);
    if (players === 12) reaches.add(plan.riverReach.join(','));
    const allocated = new Set<string>();
    for (const parcel of plan.parcels) {
      const block = plan.blocks[parcel.blockIndex];
      assert.equal(block.district, 'residential');
      assert(parcel.u >= block.left && parcel.u + parcel.width <= block.right);
      assert(parcel.v >= block.top && parcel.v + parcel.height <= block.bottom);
      for (let u = parcel.u; u < parcel.u + parcel.width; u++) for (let v = parcel.v; v < parcel.v + parcel.height; v++) {
        assert(!allocated.has(`${u},${v}`), 'Parcels must be disjoint before actors are chosen');
        allocated.add(`${u},${v}`);
      }
    }
    for (const block of plan.blocks.filter(b => b.form === 'quay-court')) {
      courts++;
      const l = block.left + 2, r = block.right - 2;
      const t = block.top > plan.river ? block.top : block.top + 2;
      const b = block.bottom < plan.river ? block.bottom : block.bottom - 2;
      for (const o of plan.objects.filter(o => o.entrance || catalog.find(a => a.id === o.asset)?.category === 'parked-vehicle'))
        assert(!cells(o).some(([u, v]) => u >= l && u < r && v >= t && v < b), 'Quay courts must remain open to their waterfront');
      assert(plan.civicAprons.some(a => a.join(',') === [l, t, r, b].join(',')));
    }
  }
  assert(courts > 10);
  assert(reaches.size > 3, 'Urban reach must follow actual blocks rather than a fixed inset');
});
test('river bends outside town, keeps urban crossings straight and has no edge bypass', () => {
  for (const players of [8, 12] as const) for (const seed of [0, 1, 42, 4096, 0xffffffff]) {
    const plan = generateCity(seed, players, catalog);
    const [left, right] = urbanRiverReach(plan);
    for (let u = left; u <= right; u++) assert.equal(riverCenterAt(plan, u), plan.river);
    for (const boundary of [left, right]) {
      const direction = boundary === left ? -1 : 1;
      assert(Array.from({ length: 12 }, (_, i) => Math.abs(riverCenterAt(plan, boundary + direction * (i + 1)) - plan.river)).some(delta => delta > .8));
    }
    assert.throws(() => validateCity({ ...plan, crossings: [] }), /Unreachable/, 'No bank-to-bank route may go around river ends');
  }
});
test('residential frontages share edges instead of uniformly detached three-cell spacing', () => {
  for (const players of [8, 12] as const) {
    const houses = generateCity(42, players, catalog).objects.filter(o => o.district === 'residential' && o.entrance);
    const touching = houses.filter(a => houses.some(b => a !== b &&
      ((a.u + a.width === b.u || b.u + b.width === a.u) && a.v < b.v + b.height && b.v < a.v + a.height ||
       (a.v + a.height === b.v || b.v + b.height === a.v) && a.u < b.u + b.width && b.u < a.u + a.width)));
    assert(touching.length > houses.length / 2, `${touching.length}/${houses.length} frontage buildings have a shared edge`);
  }
});
test('reviewed apartment foundation fits its actual parcel without scaling or anchor shifts', () => {
  const asset = catalog.find(a => a.id === 'soviet-apartment-block')!;
  assert.deepEqual(buildingFootprint(asset, false), [3, 2]);
  assert.deepEqual(buildingFootprint(asset, true), [2, 3]);
  const [gx, gy] = asset.ground_in_cutout!;
  let escapedOldFootprint = false;
  for (const [x, y] of asset.foundation!.corners) {
    const u = (x - gx) / 128 + (y - gy) / 64, v = -(x - gx) / 128 + (y - gy) / 64;
    assert(Math.abs(u) <= 1.5 && Math.abs(v) <= 1);
    escapedOldFootprint ||= Math.abs(u) > 1;
  }
  assert(escapedOldFootprint, 'The old generic 2x2 footprint must demonstrably be too small');
  let checked = 0;
  for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, 12, catalog);
    for (const o of plan.objects.filter(o => o.asset === asset.id)) {
      checked++;
      assert.deepEqual([o.width, o.height], buildingFootprint(asset, o.mirrored));
      assert(plan.parcels.some(p => o.u >= p.u && o.v >= p.v && o.u + o.width <= p.u + p.width && o.v + o.height <= p.v + p.height));
    }
  }
  assert(checked > 16, 'The larger family must remain usable, not silently disappear');
});
test('reviewed wooden hall is anchored at its foundation centre, not a front corner', () => {
  const hall = catalog.find(a => a.id === 'wooden-utility-hall')!;
  assert.deepEqual(hall.ground_in_cutout, [110, 101]);
  assert.deepEqual(buildingFootprint(hall, false), [3, 2]);
  assert.deepEqual(buildingFootprint(hall, true), [2, 3]);
  for (const asset of catalog.filter(a => a.foundation)) {
    const [width, height] = buildingFootprint(asset, false);
    const [gx, gy] = asset.ground_in_cutout!;
    for (const [x, y] of asset.foundation!.corners) {
      assert(Math.abs((x - gx) / 128 + (y - gy) / 64) <= width / 2);
      assert(Math.abs(-(x - gx) / 128 + (y - gy) / 64) <= height / 2);
    }
  }
});
test('native alley fixtures use real disjoint access corridors and cannot pass by going around the block', () => {
  for (const [seed, players] of [[1, 8], [7, 12], [42, 12]] as const) {
    const plan = generateCity(seed, players, catalog);
    const probes = urbanAccessProbes(plan, 4, catalog.filter(a => a.foundation).map(a => a.id));
    assert.equal(probes.length, 4);
    const occupied = new Set(plan.objects.flatMap(cells).map(p => p.join(',')));
    const used = new Set<string>();
    for (const probe of probes) {
      assert(roadAt(plan, ...probe.road));
      assert(!roadAt(plan, ...probe.entrance));
      assert(probe.corridor.some(p => p.join(',') === probe.entrance.join(',')));
      assert(probe.corridor.some(p => p.join(',') === probe.road.join(',')));
      for (const p of probe.corridor) {
        const k = p.join(',');
        assert(!occupied.has(k));
        assert(!used.has(k), 'Test units must not block each other in a one-wide alley');
        used.add(k);
      }
    }
  }
});

test('reviewed village and apartment anchors are ground centers, without inflating their lots', () => {
  const expected = [
    ['snow-log-house', 44, 62, 1], ['village-cottage-porch', 60, 77, 1],
    ['soviet-grey-balcony-apartments', 103, 172, 2], ['soviet-brick-balcony-apartments', 92, 176, 2],
    ['soviet-walkup-apartments', 99, 180, 2], ['city-brick-shop-apartments', 98, 188, 2],
  ] as const;
  for (const [id, x, y, extent] of expected) {
    const asset = catalog.find(a => a.id === id)!;
    assert(asset.foundation, `${id}: explicit reviewed base required`);
    assert.deepEqual(asset.ground_in_cutout, [x, y]);
    for (const mirrored of [false, true]) assert.deepEqual(buildingFootprint(asset, mirrored), [extent, extent]);
  }
  const cottage = catalog.find(a => a.id === 'village-cottage-porch')!;
  assert(cottage.foundation!.corners.some(([x, y]) =>
    Math.abs((x - 66) / 128 + (y - 90) / 64) > .5 || Math.abs(-(x - 66) / 128 + (y - 90) / 64) > .5),
  'Old front-corner anchor demonstrably pushed the cottage outside its one-cell collision');
});

test('whole-catalog foundation screen corrects front-corner anchors and wide civic wings', () => {
  const expected = [
    ['city-shop-block', 59, 92, 1, 1], ['village-timber-house', 58, 96, 1, 1],
    ['village-barn', 54, 82, 1, 1], ['soviet-civic-service-station', 121, 137, 2, 2],
    ['soviet-civic-school', 122, 156, 3, 2], ['soviet-civic-administration', 118, 178, 3, 2],
    ['village-brick-row-houses', 124, 132, 2, 2], ['soviet-factory-vaulted', 119, 157, 3, 2],
  ] as const;
  for (const [id, x, y, width, height] of expected) {
    const asset = catalog.find(a => a.id === id)!;
    assert(asset.foundation);
    assert.deepEqual(asset.ground_in_cutout, [x, y]);
    assert.deepEqual(buildingFootprint(asset, false), [width, height]);
    assert.deepEqual(buildingFootprint(asset, true), [height, width]);
  }
});

test('mirror pumpjack footprint exchanges its ground axes', () => {
  const objects = Array.from({ length: 12 }, (_, seed) => generateCity(seed, 12, catalog).objects).flat().filter(o => o.asset === 'soviet-oil-pumpjack');
  assert(objects.some(o => o.mirrored));
  assert(objects.some(o => !o.mirrored));
  for (const o of objects) assert.deepEqual([o.width, o.height], o.mirrored ? [4, 1] : [1, 4]);
});
test('seed-selected river reflection preserves physical foundations and entrances', () => {
  const orientations = new Set<boolean>();
  for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, 12, catalog);
    orientations.add(plan.reflected);
    assert.equal(plan.reflected, (seed & 1) !== 0);
    for (const o of plan.objects.filter(o => o.entrance)) {
      const [u, v] = cityPoint(plan, o.u, o.v);
      const [width, height] = cityPoint(plan, o.width, o.height);
      const physical = { ...o, u, v, width, height };
      assert.deepEqual(new Set(cells(physical).map(p => p.join(','))), new Set(cells(o).map(p => cityPoint(plan, ...p).join(','))));
      const [doorU, doorV] = cityPoint(plan, ...o.entrance!);
      assert((doorU === u + width && doorV >= v && doorV < v + height) ||
        (doorV === v + height && doorU >= u && doorU < u + width));
      assert.deepEqual(cityPoint(plan, u, v), [o.u, o.v]);
    }
  }
  assert.equal(orientations.size, 2);
});
test('a native one-cell town house can use its own unused parcel strip for entry', () => {
  const asset = catalog.find(a => a.id === 'soviet-grey-shop-tower');
  assert(asset);
  assert.deepEqual(buildingFootprint(asset, false), [1, 1], 'Do not inflate collision just to make placement succeed');
  for (const seed of [0, 1, 42]) {
    const plan = generateCity(seed, 8, catalog);
    const house: CityObject | undefined = plan.objects.find(o => o.asset === asset.id);
    assert(house?.entrance, `Missing compact town house in seed ${seed}`);
    assert.deepEqual([house.width, house.height], [1, 1]);
    assert(plan.walkways.some(p => p[0] === house.entrance![0] && p[1] === house.entrance![1]));
    validateCity(plan);
  }
});
test('river boats are non-blocking decorations away from every bridge', () => {
  for (const seed of [0, 1, 42]) {
    const plan = generateCity(seed, 8, catalog);
    const boats = plan.objects.filter(o => o.waterDecoration);
    assert.equal(boats.length, 2);
    for (const boat of boats) {
      assert(waterAt(plan, boat.u, boat.v));
      assert(!boat.entrance && !boat.access);
      assert(plan.crossings.every(c => Math.abs(c - boat.u) > 2));
    }
    boats[0].u = plan.crossings[0];
    assert.throws(() => validateCity(plan), /Invalid water decoration/);
  }
});
test('oil art variants replace rather than multiply equal-bank income objectives', () => {
  for (const seed of [0, 1, 42]) {
    const plan = generateCity(seed, 8, catalog);
    for (const north of [true, false]) {
      const bank = plan.objects.filter(o => (o.v < plan.river) === north);
      assert.equal(bank.filter(o => o.asset === 'soviet-oil-pumpjack' || o.asset === 'soviet-oil-pumpjack-yard').length, 1);
      assert.equal(bank.filter(o => o.asset === 'soviet-compact-refinery' || o.asset === 'soviet-refinery-powerhouse').length, 1);
    }
  }
});
test('district classification and seed validation are explicit', () => {
  assert.equal(districtForAsset('soviet-village-shop'), 'village');
  assert.equal(districtForAsset('soviet-small-factory'), 'industrial');
  assert.throws(() => generateCity(NaN, 8, catalog));
  assert.throws(() => generateCity(-1, 12, catalog));
});
