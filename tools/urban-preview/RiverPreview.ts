import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp, { type OverlayOptions, type Region } from 'sharp';
import { buildings, crossings, quayOpeningHalfWidth, river, roadRows, size } from './RiverLayout.js';
import { blocks, keepStampPixel, pavingPixel, project, surfaceAt, unproject, type StampMask } from './UrbanSurfaces.js';
import { props, roadDetails } from './UrbanDetails.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const art = 'art-source/urban-warfare';
const output = resolve(root, art, 'river-study');
const width = 2560;
const height = 1408;
const hashes: Record<string, string> = {};
interface Cutout {
  id: string;
  output: string;
  ground_in_cutout: [number, number];
  sources: Record<string, string>;
}
async function trackedRead(path: string): Promise<Buffer> {
  const bytes = await readFile(resolve(root, path));
  hashes[path] = createHash('sha256').update(bytes).digest('hex');
  return bytes;
}
const sourceHashes = JSON.parse((await trackedRead(`${art}/source-hashes.json`)).toString()) as Record<string, string>;
async function pixels(path: string, crop?: Region) {
  let image = sharp(await trackedRead(path));
  if (path.startsWith('mods/ca/bits/misc/buildings/')) {
    assert.equal(hashes[path], sourceHashes[path.slice('mods/ca/bits/misc/buildings/'.length)], `Source replaced: ${path}`);
  }
  if (crop) image = image.extract(crop);
  return image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}
const catalog = JSON.parse((await trackedRead(`${art}/cutout-catalog.json`)).toString()) as Cutout[];
for (const script of ['RiverPreview.ts', 'RiverLayout.ts', 'UrbanDetails.ts', 'UrbanSurfaces.ts']) {
  await trackedRead(`tools/urban-preview/${script}`);
}
const bridgePath = 'mods/ca/bits/misc/buildings/Isometric_pixel_art_...-836660322-0.png';
const pavingPath = 'mods/ca/bits/misc/buildings/__Isometric_pixel_ar...-896650355-0.png';
const terrainCrops = {
  snow: { source: `${art}/road-core/snow-from-sand.png`, crop: { left: 48, top: 24, width: 32, height: 16 } },
  water: { source: 'mods/ca/bits/terrain/rubberduck/water_v01.png', crop: { left: 320, top: 160, width: 128, height: 64 } },
  road: { source: bridgePath, crop: { left: 113, top: 113, width: 8, height: 8 } },
  dirt: { source: 'mods/ca/bits/terrain/rubberduck/dirt_a_base.png', crop: { left: 48, top: 24, width: 32, height: 16 } },
};
const snow = await pixels(terrainCrops.snow.source, terrainCrops.snow.crop);
const water = await pixels(terrainCrops.water.source, terrainCrops.water.crop);
const asphalt = await pixels(terrainCrops.road.source, terrainCrops.road.crop);
const dirt = await pixels(terrainCrops.dirt.source, terrainCrops.dirt.crop);
const yard = await pixels(`${art}/road-core/asphalt-source-plane.png`);
const paving = await pixels(pavingPath);
const ground = Buffer.alloc(width * height * 4);

// Binary district masks and exact translated source pixels, never synthesized
// noise, painted cracks or arbitrary recoloring. Water wins over roads at bridges.
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const [u, v] = unproject(x + 0.5, y + 0.5);
    const surface = surfaceAt(u, v);
    const at = (y * width + x) * 4;
    if (surface === 'outside') {
      ground.set([34, 42, 48, 255], at);
      continue;
    }
    const tile = { water, road: asphalt, paving, yard, dirt, snow }[surface];
    const [sx, sy] = surface === 'paving' ? pavingPixel(x, y, u, v) : [x % tile.info.width, y % tile.info.height];
    assert(sx >= 0 && sx < tile.info.width && sy >= 0 && sy < tile.info.height);
    const from = (sy * tile.info.width + sx) * 4;
    assert.equal(tile.data[from + 3], 255, 'Terrain crop must contain no transparent holes');
    ground.set(tile.data.subarray(from, from + 4), at);
  }
}

const overlays: OverlayOptions[] = [];
const stamps: ({ asset: string; at: [number, number] } & StampMask)[] = [];
const cache = new Map<string, { input: Buffer; width: number; height: number }>();
async function stamp(asset: string, x: number, y: number, options: StampMask = {}) {
  const record = catalog.find(row => row.id === asset);
  assert(record, `Missing source cut: ${asset}`);
  let sprite = cache.get(asset);
  if (!sprite) {
    for (const [name, expected] of Object.entries(record.sources)) {
      const path = `mods/ca/bits/misc/buildings/${name}`;
      await trackedRead(path);
      assert.equal(hashes[path], expected, `Source replaced: ${name}`);
    }
    const input = await trackedRead(record.output);
    const metadata = await sharp(input).metadata();
    sprite = { input, width: metadata.width!, height: metadata.height! };
    cache.set(asset, sprite);
  }
  let input = sprite.input;
  const left = Math.round(x - record.ground_in_cutout[0]);
  const top = Math.round(y - record.ground_in_cutout[1]);
  assert(left >= 0 && top >= 0 && left + sprite.width <= width && top + sprite.height <= height);
  if (options.quayEdge !== undefined || options.clip) {
    const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let py = 0; py < info.height; py++) {
      for (let px = 0; px < info.width; px++) {
        if (!keepStampPixel(left + px, top + py, options)) data[(py * info.width + px) * 4 + 3] = 0;
      }
    }
    input = await sharp(data, { raw: info }).png().toBuffer();
  }
  overlays.push({ input, left, top });
  stamps.push({ asset, at: [left, top], ...options });
}

// Road wear and lane paint use separately bounded source stamps. Intersections
// remain free of centre lines and every road detail is clipped away from water.
for (const detail of roadDetails) {
  await stamp(detail.asset, ...project(detail.u, detail.v), { clip: detail.clip });
}
// Source sidewalks at their native repeat steps. Surface clipping removes whole
// road crossings rather than drawing curb bars across junctions or the canal.
for (const row of roadRows) {
  for (const side of [-0.48, 0.48]) {
    for (let step = 0; step < 36; step++) {
      await stamp('sidewalk-fall-east-source', ...project(step * 0.375, row + side), { clip: 'paving' });
    }
  }
}
for (const column of [1, ...crossings]) {
  for (const side of [-0.48, 0.48]) {
    for (let step = 0; step < size * 4; step++) {
      await stamp('sidewalk-rise-east-curb', ...project(column + side, step / 4), { clip: 'paving' });
    }
  }
}
// Export only terrain and ground markings for the native development-map packer.
// Buildings, bridges and raised quay faces remain independent native actors.
await mkdir(output, { recursive: true });
await sharp(ground, { raw: { width, height, channels: 4 } }).composite(overlays).png()
  .toFile(resolve(output, 'ground-layer.png'));

// Far-bank low wall and near-bank curb. Pixel masks cut precise abutment openings
// instead of dropping complete modules. No fictional mirrored wall is generated.
for (let step = 0; step < size * 8; step++) {
  const u = step / 8;
  if (step % 8 === 0) await stamp('urban-quay-wall-run', ...project(u, river.start), { quayEdge: river.start });
  if (step % 3 === 0) await stamp('sidewalk-fall-east-source', ...project(u, river.end), { quayEdge: river.end });
}
for (const u of crossings) await stamp('urban-stone-road-bridge', ...project(u, (river.start + river.end) / 2));
for (const object of [...buildings, ...props].sort((a, b) => a.u + a.v - b.u - b.v)) {
  await stamp(object.asset, ...project(object.u, object.v));
}

await mkdir(output, { recursive: true });
const rendered = await sharp(ground, { raw: { width, height, channels: 4 } }).composite(overlays).png().toBuffer();
await writeFile(resolve(output, 'urban-river-preview.png'), rendered);
const [bridgeX, bridgeY] = project(crossings[0], (river.start + river.end) / 2);
const detail = { left: bridgeX - 320, top: bridgeY - 192, width: 640, height: 384 };
await sharp(rendered).extract(detail).png().toFile(resolve(output, 'bridge-detail.png'));
const districtDetail = { left: 690, top: 85, width: 1100, height: 800 };
await sharp(rendered).extract(districtDetail).png().toFile(resolve(output, 'district-detail.png'));
await writeFile(resolve(output, 'provenance.json'), JSON.stringify({
  status: 'Source-only composition study, NOT an engine render or playable map',
  size, river, crossings, blocks, buildings, props, stamps, sources: hashes, detail, districtDetail,
  quayOpeningHalfWidth,
  quayMask: 'Keep native pixels except outside map or abs(along-bank u - bridge u) <= opening half-width; vertical abutment cuts',
  surfaceMasks: 'road/paving stamps retain alpha only on their matching land surface; water always takes precedence',
  terrainCrops: { ...terrainCrops, paving: { source: pavingPath, origin: [97, 39], basis: [[64, 32], [-32, 16]] }, yard: `${art}/road-core/asphalt-source-plane.png` },
  method: 'Native source pixels and exact translations only; no mirrored/generated artwork, no sprite scaling',
  limitations: ['Near-bank full quay art and final abutment materials remain unfinished', 'Source paving repeats and corner seams remain visible', 'No native pathfinding, footprints, river-bank height or bridge destruction validation', 'Static reference composition, not a procedural city generator or implemented income/combat system'],
}, null, 2) + '\n');
console.log(`Saved ${output}/urban-river-preview.png (development image only).`);
