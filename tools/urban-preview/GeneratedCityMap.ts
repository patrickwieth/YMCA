import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strToU8, unzipSync, zipSync } from 'fflate';
import sharp, { type Region } from 'sharp';
import { cityMapPreview } from './CityMapPreview.js';
import { generateCity, key, validateCity, waterAt, roadAt, riverCenterAt, urbanRiverReach, urbanAt, cityPoint, type CityAsset, type CityObject } from './CityGenerator.js';
import { bridgeAbutmentAt, diamondSample, groundLayerDepth, winterSnowAt } from './UrbanGroundGeometry.js';
import { civilianGarrisonRules, civilianGarrisonInheritance, civilianBotRules, bankNeighborhoodRules } from './UrbanGarrisons.js';
import { urbanAccessProbes } from './UrbanAccessProbes.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const seed = Number(process.argv[2] ?? 1);
const players = Number(process.argv[3] ?? 8);
const reviewOnly = process.argv.includes('--review');
if (players !== 8 && players !== 12) throw new Error('Usage: npm run generate-city -- <uint32 seed> <8|12>');
interface Cut extends CityAsset { output: string; ground_in_cutout: [number, number] }
const catalogBytes = await readFile(resolve(root, 'art-source/urban-warfare/cutout-catalog.json'));
const catalog: Cut[] = JSON.parse(catalogBytes.toString());
const plan = generateCity(seed, players, catalog);
const validation = validateCity(plan);
const started = Date.now();
const n = plan.size, width = n + 8, height = n * 2 + 16;
const offset = [n / 2 + 8, -n / 2];
const coord = (u: number, v: number) => { const [x, y] = cityPoint(plan, u, v); return `${x + offset[0]},${y + offset[1]}`; };
const uv = (mu: number, mv: number): [number, number] => cityPoint(plan, Math.ceil(mv / 2) + mu - offset[0], Math.floor(mv / 2) - mu - offset[1]);
const count = width * height;
const bin = Buffer.alloc(17 + count * 6);
bin[0] = 2; bin.writeUInt16LE(width, 1); bin.writeUInt16LE(height, 3);
bin.writeUInt32LE(17, 5); bin.writeUInt32LE(17 + count * 3, 9); bin.writeUInt32LE(17 + count * 4, 13);
const files: Record<string, Uint8Array> = {};
const sources: Record<string, string> = {};
const hash = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');
async function input(path: string) {
  const bytes = await readFile(resolve(root, path)); sources[path] = hash(bytes); return bytes;
}
async function pixels(path: string, crop?: Region) {
  let image = sharp(await input(path));
  if (crop) image = image.extract(crop);
  return image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}
const art = 'art-source/urban-warfare';
const snow = await pixels(`${art}/road-core/snow-from-sand.png`, { left: 48, top: 24, width: 32, height: 16 });
const water = await pixels('mods/ca/bits/terrain/rubberduck/water_v01.png', { left: 320, top: 160, width: 128, height: 64 });
const asphalt = await pixels('mods/ca/bits/misc/buildings/Isometric_pixel_art_...-836660322-0.png', { left: 113, top: 113, width: 8, height: 8 });
const dirt = await pixels('mods/ca/bits/terrain/rubberduck/dirt_a_base.png', { left: 48, top: 24, width: 32, height: 16 });
const yard = await pixels(`${art}/road-core/asphalt-source-plane.png`);
const paving = await pixels('mods/ca/bits/misc/buildings/__Isometric_pixel_ar...-896650355-0.png');
const dirtFall = await pixels(`${art}/cutouts/urban-ground-dirt-fall.png`);
const dirtRise = await pixels(`${art}/cutouts/urban-ground-dirt-rise.png`);
const civicPaving = await pixels(`${art}/cutouts/urban-ground-civic-paving.png`);
const quayPaving = await pixels(`${art}/cutouts/urban-ground-quay-paving.png`);
let sequences = '', rules = '', actors = '', actorCount = 0;
function actor(type: string, u: number, v: number, owner = 'Neutral') {
  actors += `\tActor${actorCount++}: ${type}\n\t\tOwner: ${owner}\n\t\tLocation: ${coord(u, v)}\n`;
}
function sprite(id: string, filename: string, imageOffset: [number, number], body: string, z = 0, palette = 'terrain') {
  rules += `${id.toUpperCase()}:\n\tAlwaysVisible:\n${body}\tRenderSprites:\n\t\tImage: ${id}\n\t\tPalette: ${palette}\n\tWithSpriteBody:\n\tBodyOrientation:\n\t\tQuantizedFacings: 1\n`;
  sequences += `${id}:\n\tidle:\n\t\tFilename: ${filename}\n\t\tLength: 1\n\t\tOffset: ${imageOffset.join(',')}\n\t\tZOffset: ${z}\n`;
}
const pads = new Map<string, 'village' | 'city' | 'paving' | 'snow' | 'court'>();
// Urban residual space has a designed courtyard surface, not bare snow. Whole
// native park/parking sites sit on this surface, with clear circulation between.
for (const block of plan.blocks) {
  if (block.district === 'village') continue;
  for (let u = block.left; u < block.right; u++) for (let v = block.top; v < block.bottom; v++) {
    pads.set(key(u, v), block.district === 'residential' ? 'court' : 'city');
  }
}
for (const [left, top, right, bottom] of plan.civicAprons)
  for (let u = left; u < right; u++) for (let v = top; v < bottom; v++) pads.set(key(u, v), 'court');
for (const [left, top, right, bottom] of plan.gardens)
  for (let u = left; u < right; u++) for (let v = top; v < bottom; v++) pads.set(key(u, v), 'court');
for (const o of plan.objects.filter(o => o.entrance)) {
  const margin = o.district === 'industrial' ? 1 : 0;
  for (let u = o.u - margin; u < o.u + o.width + margin; u++) for (let v = o.v - margin; v < o.v + o.height + margin; v++) if (!pads.has(key(u, v))) pads.set(key(u, v), o.district === 'village' ? 'village' : 'city');
  if (!pads.has(key(...o.entrance!))) pads.set(key(...o.entrance!), o.district === 'village' ? 'village' : 'city');
}
const formalPavingCells = new Set<string>();
for (const [left, top, right, bottom] of [...plan.civicAprons, ...plan.gardens])
  for (let u = left; u < right; u++) for (let v = top; v < bottom; v++) formalPavingCells.add(key(u, v));
const resources = new Set(plan.resources.map(([u, v]) => key(u, v)));
const walkways = new Set(plan.walkways.map(point => key(...point)));
const decals: { left: number; top: number; image: Awaited<ReturnType<typeof pixels>> }[] = [];
const decalImages = new Map<string, Awaited<ReturnType<typeof pixels>>>();
async function decal(asset: string, u: number, v: number) {
  const cut = catalog.find(a => a.id === asset); assert(cut);
  let image = decalImages.get(asset);
  if (!image) {
    image = await pixels(cut.output);
    if (plan.reflected) image = await sharp(image.data, { raw: { width: image.info.width, height: image.info.height, channels: 4 } }).flop().raw().toBuffer({ resolveWithObject: true });
    decalImages.set(asset, image);
  }
  [u, v] = cityPoint(plan, u, v);
  decals.push({ left: Math.round((u - v + offset[0] - offset[1]) * 64 - (plan.reflected ? cut.size[0] - cut.ground_in_cutout[0] : cut.ground_in_cutout[0])),  top: Math.round((u + v + offset[0] + offset[1]) * 32 - cut.ground_in_cutout[1]), image });
}
const avenueRows = plan.rows.filter(v => Math.abs(v - plan.river) === 3 || Math.abs(v - n / 4) < 4 || Math.abs(v - n * 3 / 4) < 4);
for (const v of avenueRows.filter(v => v >= 12 && v <= n - 12)) for (let u = 12; u < n - 12; u += .5) {
  if (!roadAt(plan, u, v) || !urbanAt(plan, u, v)) continue;
  if (!plan.columns.some(column => Math.abs(u - column) < .7)) await decal('street-yellow-dash-fall', u, v);
  if (Number.isInteger(u) && u % 3 === 0) await decal('bridge-asphalt-crack-a', u + .18, v + .16);
}
for (const u of plan.crossings) for (let v = 12; v < n - 12; v += .5) {
  if (Math.abs(v - plan.river) < 2 || !roadAt(plan, u, v) || !urbanAt(plan, u, v)) continue;
  if (!plan.rows.some(row => Math.abs(v - row) < .7)) await decal('street-yellow-dash-rise', u, v);
  if (Number.isInteger(v) && v % 3 === 0) await decal('bridge-asphalt-crack-b', u + .18, v + .16);
}
// Batch ground into 8x8 native-cell chunks instead of thousands of per-cell actors.
// The binary terrain remains real Water under bridges; chunks are nonblocking art only.
let chunkCount = 0;
const [riverLeft, riverRight] = urbanRiverReach(plan);
const groundCache = new Map<string, string>();
for (let mu0 = 0; mu0 < width; mu0 += 8) for (let mv0 = 0; mv0 < height; mv0 += 8) {
  const cw = 1088, ch = 288;
  const buffer = Buffer.alloc(cw * ch * 4);
  for (let mu = mu0; mu < Math.min(width, mu0 + 8); mu++) for (let mv = mv0; mv < Math.min(height, mv0 + 8); mv++) {
    const [u, v] = uv(mu, mv);
    const wet = waterAt(plan, u, v);
    const index = mu * height + mv;
    bin.writeUInt16LE(wet ? 4501 : 4500, 17 + index * 3);
    bin[19 + index * 3] = wet ? 0 : (mu * 13 + mv * 7 + seed) % 16;
    const hasResource = resources.has(key(u, v));
    if (hasResource) { bin[17 + count * 4 + index * 2] = 3; bin[18 + count * 4 + index * 2] = 12; }
    const nearColumn = plan.streets.filter(s => s.axis === 'v' && v >= s.start && v <= s.end).sort((a, b) => Math.abs(a.fixed - u) - Math.abs(b.fixed - u))[0];
    const nearRow = plan.streets.filter(s => s.axis === 'u' && u >= s.start && u <= s.end).sort((a, b) => Math.abs(a.fixed - v) - Math.abs(b.fixed - v))[0];
    const rural = !urbanAt(plan, u, v);
    const crossing = plan.crossings.reduce((best, candidate) => Math.abs(candidate - u) < Math.abs(best - u) ? candidate : best);
    const pad = pads.get(key(u, v));
    const formalPaving = formalPavingCells.has(key(u, v));
    const walkway = walkways.has(key(u, v));
    const westWalk = walkway && walkways.has(key(u - 1, v)), eastWalk = walkway && walkways.has(key(u + 1, v));
    const northWalk = walkway && walkways.has(key(u, v - 1)), southWalk = walkway && walkways.has(key(u, v + 1));
    for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
      if (Math.abs((x + .5 - 64) / 64) + Math.abs((y + .5 - 32) / 32) >= 1) continue;
      const du = (x + .5 - 64) / 128, dv = (y + .5 - 32) / 64;
      const pu = u + (plan.reflected ? -du : du) + dv;
      const pv = v + (plan.reflected ? du : -du) + dv;
      const columnDistance = nearColumn && pv >= nearColumn.start - .5 && pv <= nearColumn.end + .5 ? Math.abs(pu - nearColumn.fixed) : Infinity;
      const rowDistance = nearRow && pu >= nearRow.start - .5 && pu <= nearRow.end + .5 ? Math.abs(pv - nearRow.fixed) : Infinity;
      const distance = Math.min(columnDistance, rowDistance);
      const urbanBank = pu >= riverLeft && pu <= riverRight;
      const promenade = urbanBank && Math.abs(Math.abs(pv - plan.river) - 2) < .5;
      const riverDistance = !urbanBank && Math.abs(pv - plan.river) < 8 ? Math.abs(pv - riverCenterAt(plan, pu)) : Infinity;
      const naturalBank = riverDistance < 1.9;
      const abutment = urbanBank && bridgeAbutmentAt(plan.river, crossing, pu, pv);
      const visualWater = urbanBank ? wet && !abutment : riverDistance < 1.5;
      const arterial = (nearRow?.tier === 'arterial' && rowDistance < .62) || (nearColumn?.tier === 'arterial' && columnDistance < .62);
      const footpath = walkway && (rural ?
        ((Math.abs(pv - v) < .09 && (pu < u ? westWalk : eastWalk)) ||
         (Math.abs(pu - u) < .09 && (pv < v ? northWalk : southWalk))) :
        ((Math.abs(pv - v) < .26 || (pv < v ? northWalk : southWalk)) &&
         (Math.abs(pu - u) < .26 || (pu < u ? westWalk : eastWalk))));
      let material = visualWater ? water : naturalBank ? dirt : distance < (arterial ? .42 : .29) ? (rural ? dirt : asphalt) : promenade || (!rural && distance < .62) ? paving : footpath ? (rural ? dirt : asphalt) : pad === 'court' || pad === 'paving' ? paving : pad === 'city' ? yard : pad === 'village' ? dirt : snow;
      if (material === dirt && !naturalBank && rural) material = (rowDistance <= columnDistance) !== plan.reflected ? dirtFall : dirtRise;
      if (material === paving && promenade) material = quayPaving;
      else if (material === paving && formalPaving && distance >= .62) material = civicPaving;
      // Cleared carriageways, alleys and the promenade's center stay visible.
      // Irregular snow at their edges connects the snowy plots to the city ground.
      const shoreDistance = Math.abs(pv - plan.river);
      // A curved bank can lie on a physical water cell. Mask by the visible
      // surface, not cell-level water: otherwise snow cuts triangular tile gaps.
      const snowThreshold = !visualWater && !abutment && !footpath && distance >= (arterial ? .42 : .29) ?
        !rural ? promenade ? (shoreDistance < 1.76 || shoreDistance > 2.3 ? .38 : 1) :
          distance < .62 ? .48 : pad ? .60 : 1 : naturalBank ? .46 : 1 : 1;
      if (material !== water && winterSnowAt(seed, pu, pv, snowThreshold)) material = snow;
      // Native snow remains visible, including beneath real resource rendering.
      // Do not cover harvestable resources with an actor-layer ground image.
      if ((material === snow && !wet) || hasResource) continue;
      const gx = Math.round((plan.reflected ? v - u : u - v) * 64 + x - 64), gy = Math.round((u + v) * 32 + y - 32);
      let sx = ((gx % material.info.width) + material.info.width) % material.info.width;
      let sy = ((gy % material.info.height) + material.info.height) % material.info.height;
      if (material === dirtFall || material === dirtRise || material === civicPaving || material === quayPaving)
        [sx, sy] = diamondSample(gx, gy, material.info.width, material.info.height);
      if (material === paving) {
        const [sampleU, sampleV] = cityPoint(plan, pu, pv);
        sx = gx - Math.floor(sampleU) * 64 + Math.floor(sampleV * 2) * 32 + 97;
        sy = gy - Math.floor(sampleU) * 32 - Math.floor(sampleV * 2) * 16 + 39;
      }
      const from = (sy * material.info.width + sx) * 4;
      assert(material.data[from + 3] === 255, 'Ground donor must be opaque');
      const to = (((mv - mv0) * 32 + y) * cw + (mu - mu0) * 128 + (mv % 2) * 64 + x) * 4;
      buffer.set(material.data.subarray(from, from + 4), to);
    }
  }
  for (const { left, top, image } of decals) {
    const dx = left - (mu0 * 128 - 64), dy = top - (mv0 * 32 - 32);
    if (dx >= cw || dy >= ch || dx + image.info.width <= 0 || dy + image.info.height <= 0) continue;
    for (let y = Math.max(0, -dy); y < Math.min(image.info.height, ch - dy); y++) for (let x = Math.max(0, -dx); x < Math.min(image.info.width, cw - dx); x++) {
      const from = (y * image.info.width + x) * 4, to = ((dy + y) * cw + dx + x) * 4;
      if (!buffer[to + 3] || !image.data[from + 3]) continue;
      const alpha = image.data[from + 3] / 255;
      for (let channel = 0; channel < 3; channel++) buffer[to + channel] = Math.round(image.data[from + channel] * alpha + buffer[to + channel] * (1 - alpha));
    }
  }
  if (!buffer.some(value => value !== 0)) continue;
  chunkCount++;
  const cmu = Math.min(width - 1, mu0 + 4), cmv = Math.min(height - 1, mv0 + 4);
  const imageOffset: [number, number] = [mu0 * 128 - 64 + cw / 2 - cmu * 128 - (cmv % 2) * 64, mv0 * 32 - 32 + ch / 2 - cmv * 32];
  const signature = `${hash(buffer)}:${imageOffset}`;
  let id = groundCache.get(signature);
  if (!id) {
    id = `urban.generated.floor.${groundCache.size}`;
    const filename = `urban/${id}.png`;
    files[filename] = await sharp(buffer, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer();
    sprite(id, filename, imageOffset, '\tImmobile:\n\t\tOccupiesSpace: false\n', groundLayerDepth(width, height));
    groundCache.set(signature, id);
  }
  actor(id, ...uv(cmu, cmv));
}
const incomes: Record<string, [string, number]> = { 'soviet-district-bank': ['Bank', 25], 'soviet-oil-pumpjack': ['Oelfoerderanlage', 20], 'soviet-oil-pumpjack-yard': ['Oelfoerderanlage', 20], 'soviet-compact-refinery': ['Raffinerie', 30], 'soviet-refinery-powerhouse': ['Raffinerie', 30] };
const registered = new Map<string, string>();
async function registerObject(o: CityObject): Promise<string> {
  const signature = `${o.asset}:${o.mirrored}:${o.width}:${o.height}`;
  const existing = registered.get(signature); if (existing) return existing;
  const cut = catalog.find(a => a.id === o.asset); assert(cut);
  const id = `urban.generated.object.${registered.size}`, filename = `urban/${id}.png`;
  const original = await input(cut.output);
  const mirrored = o.mirrored !== (plan.reflected && (!!o.entrance || cut.category.startsWith('courtyard') || cut.category === 'river-prop'));
  const [objectWidth, objectHeight] = cityPoint(plan, o.width, o.height);
  files[filename] = mirrored ? await sharp(original).flop().png().toBuffer() : original;
  const groundX = mirrored ? cut.size[0] - cut.ground_in_cutout[0] : cut.ground_in_cutout[0];
  let body = `\tImmobile:\n\t\tOccupiesSpace: ${cut.category === 'parked-vehicle' ? 'true' : 'false'}\n`;
  if (cut.category.startsWith('courtyard')) body = `\tBuilding:\n\t\tDimensions: ${objectWidth},${objectHeight}\n\t\tFootprint: ${Array.from({ length: objectHeight }, () => 'x'.repeat(objectWidth)).join(' ')}\n`;
  if (o.entrance) {
    body = `\tBuilding:\n\t\tDimensions: ${objectWidth},${objectHeight}\n\t\tFootprint: ${Array.from({ length: objectHeight }, () => 'x'.repeat(objectWidth)).join(' ')}\n\tHealth:\n\t\tHP: 100000\n\tHitShape:\n\tTooltip:\n\t\tName: ${o.asset.replaceAll('-', ' ')}\n\tSelectable:\n\tSelectionDecorations:\n\tTargetable:\n\t\tTargetTypes: Ground, Structure\n\tUrbanBuildingDetails:\n\t\tKind: ${(o.civicRole === 'fire' ? 'Feuerwehrdepot' : o.civicRole === 'police' ? 'Polizeistation' : undefined) ?? incomes[o.asset]?.[0] ?? (o.district === 'village' ? 'Dorfgebaeude' : o.district === 'industrial' ? 'Industriegebaeude' : 'Stadtgebaeude')}\n`;
    if (!incomes[o.asset] && !o.civicRole && o.district !== 'industrial') body += '\t\tNeighborhoodContributor: true\n';
    if (!incomes[o.asset] && !o.civicRole) body += civilianGarrisonInheritance;
    if (incomes[o.asset]) body += `\tMustBeDestroyed:\n\tUrbanIncomeBuilding:\n\t\tCapacity: 6\n\t\tIncome: ${incomes[o.asset][1]}\n${o.asset === 'soviet-district-bank' ? bankNeighborhoodRules : ''}\t\tIncomeMilliseconds: 5000\n\t\tCombatMilliseconds: 4000\n\tWithIdleOverlay@URBAN-FLAG:\n\t\tImage: ctflag\n\t\tSequence: idle\n\t\tPalette: player\n\t\tIsPlayerPalette: true\n\t\tOffset: 0,724,0\n\t\tRequiresCondition: urban-occupied\n`;
  }
  if (o.entrance && (incomes[o.asset] || !o.civicRole)) {
    const flagOffset = `0,0,${Math.round(Math.max(0, cut.ground_in_cutout[1] - 8) * 1448 / 64)}`;
    if (incomes[o.asset]) body = body.replace('Offset: 0,724,0', `Offset: ${flagOffset}`);
    else body += `\tWithIdleOverlay@URBAN-FLAG:\n\t\tOffset: ${flagOffset}\n`;
  }
  sprite(id, filename, [cut.size[0] / 2 - groundX, cut.size[1] / 2 - cut.ground_in_cutout[1]], body);
  registered.set(signature, id); return id;
}
for (const object of plan.objects) actor(await registerObject(object), object.u, object.v);
files['urban/winter-trees.pal'] = await input('mods/ca/bits/winter/winter.pal');
for (const [i, source] of ['t01', 't03'].entries()) {
  const image = `urban/winter-tree-${i}.win`;
  files[image] = await input(`mods/ca/bits/winter/${source}.win`);
  sprite(`urban.generated.tree.${i}`, image, [0, 0], '\tImmobile:\n\t\tOccupiesSpace: true\n', 0, 'urban-winter-trees');
}
for (const tree of plan.trees) actor(`urban.generated.tree.${tree.variant}`, tree.u, tree.v);
const bridge = catalog.find(a => a.id === 'urban-stone-road-bridge'); assert(bridge);
const bridgeOriginal = await input(bridge.output);
files['urban/bridge.png'] = plan.reflected ? await sharp(bridgeOriginal).flop().png().toBuffer() : bridgeOriginal;
sprite('urban.generated.bridge', 'urban/bridge.png', [(plan.reflected ? -1 : 1) * (bridge.size[0] / 2 - bridge.ground_in_cutout[0]), bridge.size[1] / 2 - bridge.ground_in_cutout[1]], `\tBuilding:\n\t\tDimensions: ${plan.reflected ? '3,1' : '1,3'}\n\t\tFootprint: ${plan.reflected ? '===' : '= = ='}\n\tHealth:\n\t\tHP: 100000\n\tHitShape:\n\tGroundLevelBridge:\n\t\tTerrainType: Clear\n\t\tType: UrbanGeneratedBridge\n`);
for (const u of plan.crossings) actor('urban.generated.bridge', u, plan.river - 1);
const quay = catalog.find(a => a.id === 'urban-quay-wall-run'); assert(quay);
const quayPixels = await sharp(await input(quay.output)).ensureAlpha().raw().toBuffer();
assert.deepEqual(quay.size, [64, 62], 'Half-module joins require the reviewed native quay cut');
// Half-length source modules make exactly one-cell bridge openings. The near
// bank shows only the original curb cap: its retaining face is hidden by land.
for (const bank of ['far', 'near'] as const) for (let half = 0; half < 2; half++) {
  const data = Buffer.from(quayPixels);
  if (bank === 'near') for (let y = 0; y < 62; y++) for (let x = 0; x < 64; x++)
    if (y > x / 2 + 8) data[(y * 64 + x) * 4 + 3] = 0;
  const id = `urban.generated.quay.${bank}.${half}`, filename = `urban/${id}.png`;
  files[filename] = await sharp(data, { raw: { width: 64, height: 62, channels: 4 } }).extract({ left: half * 32, top: 0, width: 32, height: 62 }).png().toBuffer();
  if (plan.reflected) files[filename] = await sharp(files[filename]).flop().png().toBuffer();
  sprite(id, filename, [(plan.reflected ? -1 : 1) * (half * 32 - 16), 39], '\tImmobile:\n\t\tOccupiesSpace: false\n');
  const [left, right] = urbanRiverReach(plan);
  for (let u = left; u < right; u++) {
    const midpoint = u + half * .5 + .25;
    if (!plan.crossings.some(crossing => Math.abs(midpoint - crossing) < .5))
      actor(id, u, plan.river + (bank === 'far' ? -2 : 1));
  }
}
// Share the already-tested, map-local infantry rules, not global actor overrides.
const prototype = unzipSync(await input('mods/ca/maps/soviet-winter-city-dev.oramap'));
const unitRules = new TextDecoder().decode(prototype['urban-rules.yaml']).match(/^URBAN\.(?:INFANTRY|PROBE)\.[^\n]+:\n(?:\t[^\n]*\n)*/gm);
assert(unitRules?.length === 5, 'Regenerate native-map before generating cities.');
// Keep stock definitions untouched (their legacy duplicate Inherits keys cannot
// safely be overlaid). These variants inherit production prerequisites and are
// recruitable from the ordinary barracks, with explicit names to distinguish them.
let localUnits = unitRules.join('').replace(/^(URBAN\.PROBE\.1:\n\tInherits:[^\n]*\n)/gm, '$1\t-Buildable:\n');
for (const [type, name] of [['RIFLE', 'Urban Rifle Infantry'], ['FLAME', 'Urban Assault Flamethrower'], ['ROCKET', 'Urban Rocket Infantry']]) localUnits = localUnits.replace(new RegExp(`(URBAN\\.INFANTRY\\.${type}:\\n\\tInherits:[^\\n]*\\n)`), `$1\tTooltip:\n\t\tName: ${name}\n`);
rules += civilianGarrisonRules + localUnits;
let playerYaml = '';
for (const [i, [u, v]] of plan.starts.entries()) {
  const owner = `Multi${i}`;
  playerYaml += `\tPlayerReference@${owner}:\n\t\tName: ${owner}\n\t\tPlayable: True\n\t\tLockFaction: True\n\t\tFaction: russia\n\t\tTeam: ${i < players / 2 ? 1 : 2}\n\t\tLockTeam: True\n\t\tSpawn: ${i + 1}\n\t\tLockSpawn: True\n`;
  actor('mpspawn', u, v);
}
const worldRules = `World:\n\tUrbanSaveMapRetention:\n\tPaletteFromFile@URBANWINTERTREES:\n\t\tName: urban-winter-trees\n\t\tFilename: urban/winter-trees.pal\n\t\tShadowIndex: 4\n\t-CrateSpawner:\n\tSpawnStartingUnits:\n\t\tStartingUnitsClass: urban-development\n\t\tDropdownLocked: true\n\tStartingUnits@URBAN:\n\t\tClass: urban-development\n\t\tClassName: Urban Development\n\t\tFactions: russia\n\t\tBaseActor: mcv.soviet\n\t\tSupportActors: urban.probe.0,urban.infantry.rifle,urban.infantry.rifle,urban.infantry.flame,urban.infantry.rocket\n\t\tSupportProxyActors: soviet.dummy\n\t\tInnerSupportRadius: 1\n\t\tOuterSupportRadius: 3\n\t-RubberduckMaterialTransitions:\n\tTerrainCalibrationView:\n\t\tCenter: ${coord(n / 2, plan.river)}\n\t\tZoomScale: 0.2\n\t\tMinimumZoomScale: 0.15\n\t\tScreenshotTicks: 0\nPlayer:\n\tUrbanEvacuationOrders:\n${civilianBotRules}\tShroud:\n\t\tFogCheckboxEnabled: false\n\t\tFogCheckboxLocked: true\n\t\tExploredMapCheckboxEnabled: true\n\t\tExploredMapCheckboxLocked: true\n`;
const yaml = `MapFormat: 12\nRequiresMod: ca\nTitle: [DEV] Generated Winter City ${players}P / Seed ${seed}\nAuthor: YMCA Seeded Urban Generator v1\nTileset: RUBBERDUCK-TEMPERATE\nMapSize: ${width},${height}\nBounds: 2,2,${width - 4},${height - 4}\nVisibility: Lobby\nCategories: Development, Urban Warfare, Generated Urban\nPlayers:\n\tPlayerReference@Neutral:\n\t\tName: Neutral\n\t\tOwnsWorld: True\n\t\tNonCombatant: True\n\t\tFaction: russia\n\tPlayerReference@Creeps:\n\t\tName: Creeps\n\t\tNonCombatant: True\n\t\tFaction: russia\n${playerYaml}Actors:\n${actors}Rules: urban-rules.yaml\nSequences: urban-sequences.yaml\n`;
files['map.yaml'] = strToU8(yaml);
files['map.bin'] = bin;
files['urban-rules.yaml'] = strToU8(worldRules + rules);
files['urban-sequences.yaml'] = strToU8(sequences);
files['urban-plan.json'] = strToU8(JSON.stringify(plan));
files['map.png'] = await cityMapPreview(plan);
assert.deepEqual(await sharp(await input('mods/ca/bits/terrain/rubberduck/urban_snow_base.png')).ensureAlpha().raw().toBuffer(), await sharp(await input(`${art}/road-core/snow-from-sand.png`)).ensureAlpha().raw().toBuffer(), 'Native snow must preserve the authorized derivative pixels; only frame metadata differs');
await input('mods/ca/bits/terrain/rubberduck/urban_snow_base.yaml');
await input('tools/urban-preview/CityGenerator.ts');
await input('tools/urban-preview/UrbanGroundGeometry.ts');
await input('tools/urban-preview/UrbanAccessProbes.ts');
await input('tools/urban-preview/UrbanGarrisons.ts');
await input('mods/ca/bits/terrain/rubberduck/urban_water_base.png');
await input('mods/ca/tilesets/rubberduck-temperate.yaml');
await input('tools/urban-preview/PrepareCityAssets.ts');
await input('tools/urban-preview/GeneratedCityMap.ts');
await input('tools/urban-preview/CityMapPreview.ts');
files['urban-provenance.json'] = strToU8(JSON.stringify({ generatorVersion: 1, catalogSha256: hash(catalogBytes), sources, mirrorMethod: 'horizontal pixel reflection; swapped pumpjack footprint axes; reflected ground anchor; originals untouched' }, null, 2));
// OpenRA hashes yaml/bin/lua and map.png, but not JSON or custom sprite PNGs.
// Include the recipe/art fingerprint in a YAML comment so changed source art or
// generator revisions get distinct UIDs and archived packages cannot shadow them.
const recipeFingerprint = hash(files['urban-provenance.json']);
files['map.yaml'] = strToU8(`# Urban recipe fingerprint: ${recipeFingerprint}\n${yaml}`);
const stem = `urban-generated-${players}-${seed.toString(16).padStart(8, '0')}`;
const mapPath = resolve(root, `mods/ca/${reviewOnly ? 'development-maps' : 'maps'}/${stem}.oramap`);
await mkdir(dirname(mapPath), { recursive: true });
function mapIdentity(data: Uint8Array): string {
  const digest = createHash('sha1');
  for (const [name, bytes] of Object.entries(unzipSync(data)))
    if (/\.(yaml|bin|lua)$/.test(name) || name === 'map.png') digest.update(bytes);
  return digest.digest('hex');
}
async function publish(path: string, data: Uint8Array) {
  const previous = await readFile(path).catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return undefined; throw error; });
  if (previous?.equals(data)) return;
  let retainedUidPath: string | undefined;
  async function retain(archivePath: string) {
    await mkdir(dirname(archivePath), { recursive: true });
    await writeFile(archivePath, previous!, { flag: 'wx' }).catch(async (error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') throw error;
      assert.deepEqual(await readFile(archivePath), previous, 'Archive collision');
    });
  }
  if (previous) {
    const name = `${basename(path, '.oramap')}-archive-${hash(previous).slice(0, 16)}.oramap`;
    // Back up outside scanned map folders first. If a running game holds the
    // destination open, a failed replacement must not create a duplicate UID.
    await retain(resolve(root, `${art}/generated/archive/${name}`));
    if (mapIdentity(previous) !== mapIdentity(data)) retainedUidPath = resolve(root, `mods/ca/development-maps/${name}`);
  }
  const temporary = `${path}.${process.pid}.${process.hrtime.bigint()}.tmp`;
  try {
    await writeFile(temporary, data, { flag: 'wx' });
    await rename(temporary, path);
    if (retainedUidPath) await retain(retainedUidPath);
  }
  finally { await rm(temporary, { force: true }); }
}
if (reviewOnly) files['map.yaml'] = strToU8(new TextDecoder().decode(files['map.yaml']).replace('Visibility: Lobby', 'Visibility: 0'));
const archive = zipSync(files, { level: 6, mtime: new Date(2000, 0, 1) });
await publish(mapPath, archive);
// Separate diagnostics: never attach automatic movement orders to the public map.
let diagnosticRules = worldRules.replace('ScreenshotTicks: 0', 'ScreenshotTicks: 500').replace('Player:\n', 'Player:\n\t-ConquestVictoryConditions:\n\t-CheckpointVictoryConditions:\n') + rules;
const publicActors = actors;
for (const [i, u] of plan.crossings.entries()) {
  const id = `urban.generated.probe.${i}`;
  diagnosticRules += `${id.toUpperCase()}:\n\tInherits: URBAN.PROBE.${i % 2}\n\tPlateauMovementProbe:\n\t\tLoweredCliffFoot: true\n\t\tLoweredGroundTemplate: 4500\n\t\tCliffTop: ${coord(u, plan.river - 5)}\n\t\tCliffBottom: ${coord(u, plan.river + 5)}\n`;
  actor(id, u, plan.river - 5, 'Multi0');
}
for (const [i, site] of plan.services.entries()) for (let lane = 0; lane < 2; lane++) {
  const id = `urban.generated.service-probe.${i}.${lane}`;
  const [su, sv] = site.roadConnection[lane], [tu, tv] = site.driveway[lane * 2];
  diagnosticRules += `${id.toUpperCase()}:\n\tInherits: URBAN.PROBE.0\n\tPlateauMovementProbe:\n\t\tLoweredCliffFoot: true\n\t\tLoweredGroundTemplate: 4500\n\t\tCliffTop: ${coord(su, sv)}\n\t\tCliffBottom: ${coord(tu, tv)}\n`;
  actor(id, su, sv, 'Multi0');
}
const accessProbes = urbanAccessProbes(plan, 4, catalog.filter(a => a.foundation).map(a => a.id));
for (const [i, probe] of accessProbes.entries()) {
  diagnosticRules += `${probe.id.toUpperCase()}:\n\tInherits: URBAN.PROBE.${i % 2}\n\tPlateauMovementProbe:\n\t\tLoweredCliffFoot: true\n\t\tLoweredGroundTemplate: 4500\n\t\tCliffTop: ${coord(...probe.road)}\n\t\tCliffBottom: ${coord(...probe.entrance)}\n\t\tCorridorCells: ${probe.corridor.map(p => coord(...p)).join(', ')}\n`;
  actor(probe.id, ...probe.road, 'Multi0');
}
const diagnostic = { ...files, 'urban-access-probes.json': strToU8(JSON.stringify(accessProbes)), 'map.yaml': strToU8(`# Urban recipe fingerprint: ${recipeFingerprint}\n` + yaml.replace('Visibility: Lobby', 'Visibility: 0').replace(`Actors:\n${publicActors}`, `Actors:\n${actors}`)), 'urban-rules.yaml': strToU8(diagnosticRules) };
const diagnosticPath = resolve(root, `mods/ca/development-maps/${stem}-lab.oramap`);
await publish(diagnosticPath, zipSync(diagnostic, { level: 6, mtime: new Date(2000, 0, 1) }));
const buildingFamilyCounts = Object.fromEntries(catalog.filter(a => ['building', 'building-group'].includes(a.category))
  .map(a => [a.id, plan.objects.filter(o => o.asset === a.id && o.entrance).length]));
const buildingCoverage = {
  availableFamilies: Object.keys(buildingFamilyCounts).length,
  usedFamilies: Object.values(buildingFamilyCounts).filter(count => count > 0).length,
  missingFamilies: Object.keys(buildingFamilyCounts).filter(id => buildingFamilyCounts[id] === 0),
  familyCounts: buildingFamilyCounts,
};
const landscapeCounts = Object.fromEntries(catalog.filter(a => a.category === 'courtyard')
  .map(a => [a.id, plan.objects.filter(o => o.asset === a.id).length]));
const landscapeCoverage = {
  availableMotifs: Object.keys(landscapeCounts).length,
  usedMotifs: Object.values(landscapeCounts).filter(count => count > 0).length,
  missingMotifs: Object.keys(landscapeCounts).filter(id => landscapeCounts[id] === 0),
  counts: landscapeCounts,
};
const report = { seed, players, buildingCoverage, landscapeCoverage, mapPath, diagnosticPath, mapSha256: hash(archive), mapUid: mapIdentity(archive), recipeFingerprint, ...validation, serviceCounts: { fire: plan.services.filter(site => site.role === 'fire').length, police: plan.services.filter(site => site.role === 'police').length }, missingServiceArt: plan.missingServiceArt, objectActors: plan.objects.length, groundChunks: chunkCount, uniqueGroundSprites: groundCache.size, groundDecodedBytes: groundCache.size * 1088 * 288 * 4, groundCells: count, bytes: archive.length, generationMilliseconds: Date.now() - started, limits: ['Offline review export; regular generation is available through the in-game Urban preset', 'Straight urban canal with meandering outer reaches; bridges are internal', 'Provisional physical footprints and generic adjacent entrances', 'Equal starting resources, not a certified competitive economy', 'Ordinary garrisons use normal weapons; balance and blocked-exit stress review remain open', 'Baked lighting is reflected with mirrored source art'] };
await mkdir(resolve(root, `${art}/generated`), { recursive: true });
await writeFile(resolve(root, `${art}/generated/${stem}.json`), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
