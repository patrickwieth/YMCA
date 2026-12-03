import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { RURAL_HOMES, RETIRED_RURAL_FRONTAGES, generateCity, validateCity, roadAt, waterAt, districtForAsset, riverCenterAt, urbanRiverReach, cityPoint, cells, buildingFootprint, type CityAsset, type CityObject } from './CityGenerator.js';
import { urbanAccessProbes } from './UrbanAccessProbes.js';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));
test('team scaling keeps connected crossings and every player behind a road-free Tiberium field', () => {
  for (let players = 2; players <= 16; players++) for (const seed of [0, 1, 7, 42, 3189639203]) {
    const plan = generateCity(seed, players, catalog);
    assert.equal(plan.size, 56 + Math.ceil((players - 2) / 2) * 8);
    assert.equal(plan.crossings.length, Math.ceil(players / 2) + 1);
    for(const [i,[u,v]] of plan.starts.entries()) {
      const field=plan.resources.slice(i*25,(i+1)*25), facing=v<plan.river?1:-1;
      assert.equal(field.length,25,'Retain equal starting resource amounts');
      assert(field.every(([x,y])=>(y-v)*facing>=3 && Math.abs(y-plan.river)<Math.abs(v-plan.river)), 'City -> field -> start, with deployment clearance');
      assert(field.every(([x,y])=>!roadAt(plan,x,y)), 'Resources must not grow on approaches or cross-streets');
      assert(field.every(([x])=>Math.abs(x-u)<plan.size/(v<plan.river?Math.ceil(players/2):Math.floor(players/2))/2),'Keep each field inside its own player sector');
    }
    for (const [i, u] of plan.crossings.entries()) {
      if (i) assert(u - plan.crossings[i - 1] >= 4);
      for (let v = plan.river - 3; v <= plan.river + 3; v++) assert(roadAt(plan, u, v));
      for (const v of [plan.river - 3, plan.river + 3])
        assert(plan.streets.some(s => s.axis === 'u' && s.fixed === v && s.start <= u && s.end >= u), 'Both bridge mouths must join the bank road');
    }
    validateCity(plan);
  }
});
test('new starting fields do not displace town anchors and reroll established frontages', () => {
  // Approved town buildings from 01fd933e; outskirts may adapt to new player land.
  for(const [seed,expected] of [[18,'c061441059dbba9bc096e916c621f81fc2fa53471a77a8c0d7c12e6543395fec'],[35,'c17de79f891ae85f516188ea2437d6a3188874d97f20daa8c2cb74a78d487524']] as const) {
    const town=generateCity(seed,8,catalog).objects.filter(o=>o.entrance && o.district!=='village');
    assert.equal(createHash('sha256').update(JSON.stringify(town)).digest('hex'),expected);
  }
});
test('integer reachability keys cannot wrap an out-of-map objective onto the opposite edge', () => {
  const p=generateCity(42,4,catalog);
  p.resources.push([-1,p.size+1]);
  assert.throws(()=>validateCity(p),/Unreachable start, resource or entrance/);
});
test('residential courtyard groups have a purpose, shared access and no isolated prop fallback', () => {
  const kinds=new Set<string>(); let count=0;
  for(const [players,seed] of [[4,1],[4,42],[8,1],[12,42],[16,1]]) {
    const p=generateCity(seed,players,catalog); validateCity(p);
    const walks=new Set(p.walkways.map(([u,v])=>`${u},${v}`));
    const zones=new Set<string>();
    for(const c of p.residentialCourts ?? []) {
      count++; kinds.add(c.kind);
      assert(c.members.length>=2,'No isolated furnishing advertised as a shared court');
      const z=c.zone.join(','); assert(!zones.has(z)); zones.add(z);
      assert(walks.has(c.anchor.join(',')),'The gathering point retains an actual connected path');
      for(const i of c.members) {
        const o=p.objects[i]; assert(!o.entrance,'Court furnishing must not add garrisons or income');
        assert(o.u>=c.zone[0] && o.u<c.zone[2] && o.v>=c.zone[1] && o.v<c.zone[3]);
      }
    }
  }
  assert(count>10); assert.equal(kinds.size,3);
});
test('main rough approaches reach both physical map edges, including reflected layouts', () => {
  for(const players of [2,4,8,12,16]) for(const seed of [1,7,42]) {
    const p=generateCity(seed,players,catalog), width=p.size+8, height=p.size*2+16;
    for(const s of p.streets.filter(s=>s.tier==='approach')) {
      let hits=0;
      for(let mx=2;mx<width-2;mx++) for(let my=2;my<height-2;my++) {
        if(mx!==2 && mx!==width-3 && my!==2 && my!==height-3) continue;
        const [u,v]=cityPoint(p,Math.ceil(my/2)+mx-(p.size/2+8),Math.floor(my/2)-mx+p.size/2);
        if(v!==s.fixed) continue;
        assert(roadAt(p,u,v),'The road must not terminate before the real rectangular map boundary'); hits++;
      }
      assert(hits>=2);
    }
  }
});
test('rural compounds can approach real streets from opposite city sides without inventing back doors', () => {
  for(const players of [2,4,8,12,16]) for(const seed of [1,7,42]) {
    const p=generateCity(seed,players,catalog), groups=p.ruralCompounds!;
    assert(groups.some(c=>c.court[0]<p.size/2),'Original rural side retained');
    assert(groups.some(c=>c.court[0]>p.size/2),'Opposite rural side must not remain empty');
    assert(groups.some(c=>c.court[1]<6),'Suitable outer frontage above town must support farms');
    assert(groups.some(c=>c.court[1]>p.size-6),'Suitable outer frontage below town must support farms');
    for(const c of groups) {
      const b=p.blocks[c.blockIndex];
      assert(roadAt(p,...c.approach));
      assert(c.approach[0]===b.left-1 || c.approach[0]===b.right || c.approach[1]===b.top-1 || c.approach[1]===b.bottom);
      assert.equal(c.members.filter(i=>p.objects[i].entrance).length,2);
    }
  }
});
test('narrow small-map work parcels retain both income pairs after service parking', () => {
  for (const players of [2, 3, 4]) for (const seed of [3189639203, 3598497569]) {
    const plan = generateCity(seed, players, catalog);
    validateCity(plan);
    assert.equal(plan.objects.filter(o => ['soviet-oil-pumpjack', 'soviet-oil-pumpjack-yard'].includes(o.asset)).length, 2);
    assert.equal(plan.objects.filter(o => ['soviet-compact-refinery', 'soviet-refinery-powerhouse', 'urban-refinery-plant'].includes(o.asset)).length, 2);
    assert(!plan.objects.some(o => catalog.find(a => a.id === o.asset)?.runtimeExclusionReason));
  }
});
for (const players of [8, 12] as const) {
  test(`${players} players: 64 seeds have connected starts, doors, resources and disjoint footprints`, () => {
    const used = new Set<string>();
    const layouts = new Set<string>();
    for (let seed = 0; seed < 64; seed++) {
      const plan = generateCity(seed, players, catalog);
      const stats = validateCity(plan);
      assert.equal(plan.starts.length, players);
      assert.equal(plan.resources.length, players * 25);
      assert.equal(plan.objects.filter(o => o.asset === 'soviet-district-bank').length, players);
      assert.equal(plan.objects.filter(o => ['soviet-oil-pumpjack', 'soviet-oil-pumpjack-yard'].includes(o.asset)).length, players / 2);
      assert.equal(plan.objects.filter(o => ['soviet-compact-refinery', 'soviet-refinery-powerhouse', 'urban-refinery-plant'].includes(o.asset)).length, players / 2);
      assert.equal(plan.industrialCenters.length, 2);
      assert(stats.buildings >= 100);
      assert(plan.objects.some(o => o.mirrored));
      for (const house of plan.objects.filter(o => o.entrance)) for (const [u, v] of cells(house))
        assert(Math.abs(v - riverCenterAt(plan, u)) >= 3, 'Foundations need clearance from the rendered natural shoreline');
      plan.objects.filter(o => o.entrance).forEach(o => used.add(o.asset));
      layouts.add(JSON.stringify([plan.columns, plan.rows, plan.objects]));
      assert.deepEqual(plan, generateCity(seed, players, catalog));
    }
    assert.equal(layouts.size, 64);
    for (const asset of catalog.filter(a => ['building', 'building-group'].includes(a.category) && !a.runtimeExclusionReason)) assert(used.has(asset.id), `Unused building: ${asset.id}`);
  });
}
test('neighborhood layouts retain broad per-map variety and all source families across seeds', () => {
  const used = new Set<string>();
  const structures = catalog.filter(a => ['building', 'building-group'].includes(a.category) && !a.runtimeExclusionReason);
  assert(catalog.filter(a => ['building','building-group'].includes(a.category)).length >= 70,
    'Retired rural frontage sources remain preserved in the catalog');
  for (const players of [8, 9, 12, 16]) for (let seed = 0; seed < 64; seed++) {
    const plan = generateCity(seed, players, catalog);
    const families = new Set(plan.objects.filter(o => o.entrance).map(o => o.asset));
    families.forEach(id => used.add(id));
    assert(families.size >= Math.floor(structures.length * .7), 'Paired neighborhoods may reuse appropriate families; they are not an asset showroom');
    assert(!plan.objects.some(o => RETIRED_RURAL_FRONTAGES.includes(o.asset) && o.district!=='residential'),
      'Former rural frontage cuts belong in town, never in farm compounds');
    for (const o of plan.objects.filter(o => o.entrance && o.district==='village'))
      assert(RURAL_HOMES.includes(o.asset) || ['village-barn','village-livestock-stable','soviet-civic-service-station'].includes(o.asset),
        `Non-rural building leaked into outskirts: ${o.asset}`);
    for (const object of plan.objects.filter(o => /warehouse|workshop|factory/.test(o.asset)))
      assert.equal(object.district, 'industrial');
  }
  for (const asset of structures) assert(used.has(asset.id), `Source family lost across layouts: ${asset.id}`);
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
      assert(parcel.street.startsWith('court:') || parcel.street.startsWith('garden-front:') || (object.mirrored ? object.u === block.left : object.v === block.top));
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

test('landscape features belong to planned sites without blocking protected circulation', () => {
  const used = new Set<string>();
  const sites = catalog.filter(a => a.category === 'courtyard' && a.id !== 'urban-court-service-yard-wall' && !a.runtimeExclusionReason);
  assert.equal(sites.length, 3, 'Raised parking and baked park islands are retained as sources, not required runtime decoration');
  for (const [seed, players] of [[1, 6], [42, 10], [1, 8], [42, 12], [7, 12], [13, 16]]) {
    const plan = generateCity(seed, players, catalog);
    const walkways = new Set(plan.walkways.map(p => p.join(',')));
    for (const asset of sites) {
      const placed = plan.objects.filter(o => o.asset === asset.id);
      if (placed.length) used.add(asset.id);
      assert(!plan.objects.some(o => o.asset === 'urban-court-service-yard-wall' || o.asset === 'urban-court-parking'));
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
  for (const asset of sites) assert(used.has(asset.id), `Landscape motif lost across reviewed layouts: ${asset.id}`);
});

test('public park furniture is independently placed on native ground with clear path access', () => {
  const furniture = catalog.filter(a => a.category === 'park-furniture');
  const used = new Set<string>();
  const excluded = new Set(catalog.filter(a => a.runtimeExclusionReason).map(a => a.id));
  for (const players of [2, 8, 12, 16]) for (let seed = 0; seed < 16; seed++) {
    const p = generateCity(seed, players, catalog);
    const lanes = new Set(p.walkways.map(x => x.join(',')));
    for (const o of p.objects) {
      assert(!excluded.has(o.asset));
      if (!furniture.some(a => a.id === o.asset)) continue;
      used.add(o.asset);
      assert.deepEqual([o.width, o.height], [1, 1]);
      const court=p.residentialCourts?.find(c=>c.members.includes(p.objects.indexOf(o)));
      assert(!o.entrance, 'Furniture is not a garrison');
      if(o.access) { assert(court); assert.deepEqual(o.access,court.anchor); }
      assert(!lanes.has(`${o.u},${o.v}`));
      assert(p.subBlocks.some(z => z.use === 'park' && o.u >= z.left && o.u < z.right && o.v >= z.top && o.v < z.bottom) ||
        (court && p.subBlocks.some(z=>z.use==='housing' && o.u>=z.left && o.u<z.right && o.v>=z.top && o.v<z.bottom)),
        'Furniture belongs to a public park or an explicit connected residential court');
      if (o.asset === 'urban-park-bench')
        assert(lanes.has(`${o.u + (o.mirrored ? 0 : 1)},${o.v + (o.mirrored ? 1 : 0)}`), 'Seat faces an actual connected path');
    }
    validateCity(p);
  }
  for (const asset of furniture) assert(used.has(asset.id), `Furniture never placed: ${asset.id}`);
});

test('every core cell has a land use, without requiring parks to be filled with blocking sites', () => {
  for (const players of [8, 12, 16]) for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, players, catalog);
    const assigned = new Set([
      ...plan.objects.flatMap(cells), ...plan.walkways,
      ...plan.trees.map(t => [t.u, t.v]),
      ...plan.services.flatMap(s => [...s.driveway, ...s.roadConnection]),
      ...plan.subBlocks.flatMap(z => Array.from({ length: (z.right - z.left) * (z.bottom - z.top) }, (_, i) =>
        [z.left + i % (z.right - z.left), z.top + Math.floor(i / (z.right - z.left))])),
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
    for (const z of plan.subBlocks.filter(z => z.use === 'park')) {
      let open = 0;
      for (let u = z.left; u < z.right; u++) for (let v = z.top; v < z.bottom; v++) if (!solid.has(`${u},${v}`)) open++;
      assert(open >= Math.min(z.right - z.left, z.bottom - z.top), 'A park must retain open ground and traversable circulation');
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
    assert.equal(plan.blocks.filter(b => b.form === 'civic-square').length, 2, 'A civic square on each bank, including small cities');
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
test('approved winter farm derivatives are actually selected for rural buildings and yard details', () => {
  const expected = new Set(['village-farmhouse-winter','village-livestock-stable','village-reclaimed-greenhouse','wooden-firewood-shelter','wooden-roofed-well']);
  for (let seed=0; seed<32; seed++) {
    const p = generateCity(seed,8,catalog);
    validateCity(p);
    for (const o of p.objects) if (expected.has(o.asset)) {
      assert.equal(o.district,'village');
      if (o.asset === 'village-farmhouse-winter' || o.asset === 'village-livestock-stable') {
        assert(o.entrance);
        assert.equal(catalog.find(a => a.id === o.asset)?.frontage,'u');
      } else {
        assert(!o.entrance, 'Greenhouse, well and firewood shelter are yard scenery, not new garrisons');
        assert(p.ruralCompounds?.some(c => c.members.includes(p.objects.indexOf(o))) || p.objects.some(h => h.entrance && h.district === 'village' &&
          Math.max(h.u-o.u,0,o.u-(h.u+h.width-1))+Math.max(h.v-o.v,0,o.v-(h.v+h.height-1)) === 1),
          'Farm details need an actual rural host, not an apartment or factory merely near the map edge');
      }
      expected.delete(o.asset);
    }
  }
  assert.equal(expected.size,0, `Supplied artwork never placed: ${[...expected]}`);
});

test('village entrance facades face a nearby actual lane', () => {
  const families = new Set(catalog.filter(a => districtForAsset(a.id) === 'village' && !['wooden-utility-hall', 'soviet-village-shop'].includes(a.id)).map(a => a.id));
  let checked = 0;
  for (let seed = 0; seed < 16; seed++) {
    const plan = generateCity(seed, 12, catalog);
    for (const o of plan.objects.filter(o => o.entrance && o.district === 'village' && families.has(o.asset))) {
      checked++;
      const [u, v] = o.entrance!;
      const facesU = catalog.find(a => a.id === o.asset)?.frontage === 'u' ? !o.mirrored : o.mirrored;
      const compound = plan.ruralCompounds?.find(c => c.members.includes(plan.objects.indexOf(o)));
      assert(compound, 'Rural dwellings belong to explicit compounds');
      assert(facesU ? u <= compound.court[0] : v <= compound.court[1], 'Facade opens toward the shared court');
      assert(Math.abs(u-compound.court[0])+Math.abs(v-compound.court[1])<=4, 'Doors stay close to their own court');
      assert(plan.walkways.some(([x,y]) => x===u && y===v), 'Door opens onto connected courtyard access');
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
      facings.add(`${depot.asset}:${depot.mirrored !== plan.reflected}`);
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
      const park = plan.subBlocks.find(z => z.blockIndex === plan.blocks.indexOf(block) && z.use === 'park')!;
      assert(park, 'Quay courts retain a planned waterfront park');
      assert(block.top > plan.river ? park.top === block.top : park.bottom === block.bottom);
      for (const o of plan.objects.filter(o => o.entrance || catalog.find(a => a.id === o.asset)?.category === 'parked-vehicle'))
        assert(!cells(o).some(([u, v]) => u >= park.left && u < park.right && v >= park.top && v < park.bottom), 'Waterfront park must stay free of buildings and parked vehicles');
      assert(plan.gardens.some(a => a.join(',') === [park.left, park.top, park.right, park.bottom].join(',')));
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
    assert(probes.some(p => p.asset.startsWith('urban-court-')), 'Native probes must enter a planned park, not only test houses');
    assert(probes.some(p => !p.asset.startsWith('urban-court-')), 'Retain house-door movement coverage');
    const occupied = new Set(plan.objects.flatMap(cells).map(p => p.join(',')));
    const used = new Set<string>();
    for (const probe of probes) {
      assert(roadAt(plan, ...probe.road));
      assert(!roadAt(plan, ...probe.entrance));
      assert(probe.corridor.some(p => p.join(',') === probe.entrance.join(',')));
      assert(probe.corridor.some(p => p.join(',') === probe.road.join(',')));
      if (probe.waypoints) {
        assert.deepEqual(probe.waypoints[0], probe.road);
        assert.deepEqual(probe.waypoints[probe.waypoints.length - 1], probe.entrance);
        for (let i = 1; i < probe.waypoints.length; i++) {
          const a: [number, number] = probe.waypoints[i - 1];
          const b: [number, number] = probe.waypoints[i];
          assert.equal(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 1);
          assert(probe.corridor.some(p => p.join(',') === b.join(',')));
        }
      }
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
    ['city-shop-block', 135, 202, 1, 1], ['village-timber-house', 107, 141, 1, 1],
    ['village-barn', 198, 199, 1, 1], ['soviet-civic-service-station', 127, 176, 2, 2],
    ['soviet-civic-school', 128, 176, 3, 2], ['soviet-civic-administration', 129, 178, 3, 2],
    ['village-brick-row-houses', 127, 162, 2, 2], ['soviet-factory-vaulted', 128, 175, 3, 2],
  ] as const;
  for (const [id, x, y, width, height] of expected) {
    const asset = catalog.find(a => a.id === id)!;
    assert(asset.foundation);
    const crop = (asset as CityAsset & { crop: number[] }).crop;
    assert.deepEqual(asset.ground_in_cutout!.map((value, i) => value + crop[i]), [x, y],
      'Source-space anchor must survive transparent-bound tightening');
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
      assert.equal(bank.filter(o => o.asset === 'soviet-oil-pumpjack' || o.asset === 'soviet-oil-pumpjack-yard').length, 2);
      assert.equal(bank.filter(o => o.asset === 'soviet-compact-refinery' || o.asset === 'soviet-refinery-powerhouse' || o.asset === 'urban-refinery-plant').length, 2);
    }
  }
});
test('income quotas scale per player and all supplied commerce variants are used', () => {
  const ids=['urban-konsum','urban-supermarket','urban-weekly-market','urban-market-hall'];
  const seen=new Set<string>();
  for(let players=2;players<=16;players++) for(const seed of [0,1,7,42]) {
    const p=generateCity(seed,players,catalog);
    assert.equal(p.objects.filter(o=>o.asset==='soviet-district-bank').length,players);
    const markets=p.objects.filter(o=>ids.includes(o.asset));
    assert.equal(markets.length,players);
    for(const o of markets) {
      seen.add(o.asset);assert(o.entrance && o.district==='residential');
      assert(p.subBlocks.some(z=>z.use==='housing' && o.u>=z.left && o.v>=z.top && o.u+o.width<=z.right && o.v+o.height<=z.bottom));
    }
    const industry=p.objects.filter(o=>['soviet-oil-pumpjack','soviet-oil-pumpjack-yard','soviet-compact-refinery','soviet-refinery-powerhouse','urban-refinery-plant'].includes(o.asset));
    assert(industry.length>=players && industry.length<=2*players);
  }
  assert.deepEqual([...seen].sort(),ids.sort());
});
test('district classification and seed validation are explicit', () => {
  assert.equal(districtForAsset('soviet-village-shop'), 'residential');
  assert.equal(districtForAsset('soviet-small-factory'), 'industrial');
  assert.throws(() => generateCity(NaN, 8, catalog));
  assert.throws(() => generateCity(-1, 12, catalog));
});
