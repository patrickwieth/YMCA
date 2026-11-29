import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { unzipSync, strFromU8 } from 'fflate';
import sharp from 'sharp';
const root = new URL('../../', import.meta.url);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
test('landscape plinth faces are transparent below their reviewed source surface edges', async () => {
  const catalog = JSON.parse(await readFile(new URL('art-source/urban-warfare/cutout-catalog.json', root), 'utf8'));
  const sites = catalog.filter((a: { category: string }) => ['courtyard', 'courtyard-detail'].includes(a.category));
  assert.equal(sites.length, 16);
  assert(!catalog.some((a: { id: string }) => a.id === 'urban-court-small-planter'), 'Rejected cropped planter must not return');
  for (const asset of sites) {
    assert(asset.surface_edge?.length >= 3, `${asset.id}: missing reviewed surface edge`);
    const { data, info } = await sharp(await readFile(new URL(asset.output, root))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let retained = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] === 0) continue;
      retained++;
      const sx = asset.crop[0] + x, sy = asset.crop[1] + y;
      const edge: [number, number][] = asset.surface_edge;
      for (let i = 1; i < edge.length; i++) {
        const [x0, y0] = edge[i - 1], [x1, y1] = edge[i];
        if (sx >= x0 && sx <= x1)
          assert(sy <= Math.ceil(y0 + (y1 - y0) * (sx - x0) / (x1 - x0)), `${asset.id}: exposed plinth pixel survived`);
      }
    }
    assert(retained > (asset.category === 'courtyard-detail' ? 2000 : 10000), `${asset.id}: trimming must retain the actual site`);
  }
});

test('reassembled play corner keeps complete equipment at native density on a 128x64 tile', async () => {
  const catalog = JSON.parse(await readFile(new URL('art-source/urban-warfare/cutout-catalog.json', root), 'utf8'));
  const asset = catalog.find((a: { id: string }) => a.id === 'urban-court-small-playcorner');
  assert(asset);
  assert.deepEqual(asset.size, [128, 64]);
  assert.deepEqual(asset.site_size, [1, 1]);
  const source = await sharp(await readFile(new URL(`mods/ca/bits/misc/buildings/${asset.source}`, root))).ensureAlpha().raw().toBuffer();
  const cut = await sharp(await readFile(new URL(asset.output, root))).ensureAlpha().raw().toBuffer();
  // Head, tail, spring/base, both beam ends/supports, and tire crown/sides.
  for (const [x, y, dx, dy] of [[44,28,11,18],[31,33,11,18],[41,43,11,18],[36,50,11,18],
    [72,34,-1,11],[110,52,-1,11],[76,42,-1,11],[105,52,-1,11],
    [28,74,0,-11],[38,80,0,-11],[25,80,0,-11]]) {
    const from = (y * 128 + x) * 4;
    const to = ((y + dy - asset.crop[1]) * 128 + x + dx - asset.crop[0]) * 4;
    assert.deepEqual(cut.subarray(to, to + 4), source.subarray(from, from + 4), `Clipped/altered equipment at ${x},${y}`);
  }
});

test('reassembled seating corner preserves the bench and bin without donor-background fragments', async () => {
  const catalog = JSON.parse(await readFile(new URL('art-source/urban-warfare/cutout-catalog.json', root), 'utf8'));
  const asset = catalog.find((a: { id: string }) => a.id === 'urban-court-small-seat');
  assert(asset);
  assert.deepEqual(asset.size, [128, 64]);
  const source = await sharp(await readFile(new URL('mods/ca/bits/misc/buildings/Single_tile_environm...-312668347-0.png', root))).ensureAlpha().raw().toBuffer();
  const cut = await sharp(await readFile(new URL(asset.output, root))).ensureAlpha().raw().toBuffer();
  for (const [x, y, dx, dy] of [[123,64,-30,-12],[80,89,-30,-12],[90,100,-30,-12],[120,82,-30,-12],
    [69,94,-36,-34],[65,102,-36,-34],[72,109,-36,-34]]) {
    const from = (y * 128 + x) * 4;
    const to = ((y + dy - asset.crop[1]) * 128 + x + dx - asset.crop[0]) * 4;
    assert.deepEqual(cut.subarray(to, to + 4), source.subarray(from, from + 4), `Clipped/altered furniture at ${x},${y}`);
  }
  for (let i = 0; i < cut.length; i += 4)
    assert(!cut[i + 3] || !(cut[i] > 180 && cut[i + 1] < 70 && cut[i + 2] > 180), 'Magenta donor background leaked');
});

test('embedded runtime kit is current and preserves all supplied building pixels', async () => {
  const kit = unzipSync(await readFile(new URL('OpenRA.Mods.CA/MapGeneration/UrbanRuntime/kit.zip', root)));
  const provenance = JSON.parse(strFromU8(kit['provenance.json']));
  assert.equal(provenance.prepareSha256, hash(await readFile(new URL('PrepareUrbanRuntime.ts', import.meta.url))));
  assert.equal(provenance.sourceSha256, hash(await readFile(new URL('CityGenerator.ts', import.meta.url))));
  for (const [file, expected] of Object.entries(provenance.terrainSources))
    assert.equal(hash(await readFile(new URL(file, root))), expected, 'Rebuild the kit after native terrain or preparation changes');
  for (const [file, expected] of Object.entries(provenance.nativeSources))
    assert.equal(hash(await readFile(new URL('OpenRA.Mods.CA/MapGeneration/' + file, root))), expected, 'Rebuild the runtime kit after native exporter changes');
  const catalog = JSON.parse(await readFile(new URL('art-source/urban-warfare/cutout-catalog.json', root), 'utf8'));
  assert.deepEqual(JSON.parse(strFromU8(kit['catalog.json'])), catalog);
  assert(!strFromU8(kit['planner.js']).includes('require('), 'Planner must not require a Node runtime');
  for (const asset of catalog) {
    const original = await readFile(new URL(asset.output, root));
    assert.deepEqual(kit[`art/${asset.id}.png`], new Uint8Array(original));
    if (['building', 'building-group', 'courtyard', 'courtyard-detail', 'river-prop'].includes(asset.category))
      assert.deepEqual(await sharp(kit[`art/${asset.id}.mirror.png`]).ensureAlpha().raw().toBuffer(), await sharp(original).flop().ensureAlpha().raw().toBuffer());
  }
  for (const [i, tree] of ['t01', 't03'].entries())
    assert.deepEqual(kit[`art/winter-tree-${i}.win`], new Uint8Array(await readFile(new URL(`mods/ca/bits/winter/${tree}.win`, root))));
  assert.deepEqual(kit['art/winter-trees.pal'], new Uint8Array(await readFile(new URL('mods/ca/bits/winter/winter.pal', root))));
  assert(!strFromU8(kit['units.yaml']).includes('PlateauMovementProbe:'));
  assert(strFromU8(kit['units.yaml']).includes('Name: Urban Rifle Infantry'));
  assert(strFromU8(kit['units.yaml']).includes('Name: Urban Assault Flamethrower'));
  assert(strFromU8(kit['units.yaml']).includes('Name: Urban Rocket Infantry'));
});
