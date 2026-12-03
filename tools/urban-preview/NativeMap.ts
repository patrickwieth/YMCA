import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync, strToU8 } from 'fflate';
import sharp from 'sharp';
import { buildings, crossings, river } from './RiverLayout.js';
import { civilianGarrisonRules, civilianGarrisonInheritance, civilianGarrisoner, bankNeighborhoodRules } from './UrbanGarrisons.js';
import { industrialFootprints } from './UrbanFootprints.js';
import { keepStampPixel, project, surfaceAt, unproject, type StampMask } from './UrbanSurfaces.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const art = resolve(root, 'art-source/urban-warfare');
const out = resolve(root, 'mods/ca/development-maps/urban-river-lab.oramap');
const publicOut = resolve(root, 'mods/ca/maps/soviet-winter-city-dev.oramap');
async function publish(path: string, bytes: Uint8Array) {
  let previous: Buffer | undefined;
  try { previous = await readFile(path); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  if (previous && !previous.equals(Buffer.from(bytes))) {
    const name = `${basename(path, '.oramap')}-archive-${createHash('sha256').update(previous).digest('hex').slice(0, 16)}.oramap`;
    // Retain exact historical packages/UIDs in the engine's map search folder.
    await writeFile(resolve(dirname(path), name), previous, { flag: 'wx' }).catch(async (error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') throw error;
      assert.deepEqual(await readFile(resolve(dirname(path), name)), previous, 'Archive collision');
    });
  }
  await writeFile(path, bytes);
}
const width = 40, height = 64;
const bounds = [10, 12, 23, 40];
const offset = [28, -14];
const cell = (u: number, v: number) => [Math.round(u) + offset[0], Math.round(v) + offset[1]];
const coord = (u: number, v: number) => cell(u, v).join(',');
const manifest = JSON.parse(await readFile(resolve(art, 'river-study/provenance.json'), 'utf8'));
interface Cut { id: string; category: string; output: string; ground_in_cutout: [number, number]; size: [number, number] }
const catalog: Cut[] = JSON.parse(await readFile(resolve(art, 'cutout-catalog.json'), 'utf8'));
const buildingNames: Record<string, string> = JSON.parse(await readFile(resolve(art, 'building-names.json'), 'utf8'));
const ground = await sharp(await readFile(resolve(art, 'river-study/ground-layer.png'))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const snow = await sharp(await readFile(resolve(art, 'road-core/snow-from-sand.png'))).extract({ left: 48, top: 24, width: 32, height: 16 }).ensureAlpha().raw().toBuffer();
const water = await sharp(await readFile(resolve(root, 'mods/ca/bits/terrain/rubberduck/water_v01.png'))).extract({ left: 320, top: 160, width: 128, height: 64 }).ensureAlpha().raw().toBuffer();
const files: Record<string, Uint8Array> = {};
let rules = `World:\n\tUrbanSaveMapRetention:\n\t-CrateSpawner:\n\t-SpawnStartingUnits:\n\t-TimeLimitManager:\n\t-RubberduckMaterialTransitions:\n\tTerrainCalibrationView:\n\t\tCenter: ${coord(11, 8)}\n\t\tZoomScale: 0.45\n\t\tMinimumZoomScale: 0.25\n\t\tScreenshotTicks: 600\nPlayer:\n\tUrbanEvacuationOrders:\n\t-ConquestVictoryConditions:\n\t-CheckpointVictoryConditions:\n\tShroud:\n\t\tFogCheckboxEnabled: false\n\t\tFogCheckboxLocked: true\n\t\tExploredMapCheckboxEnabled: true\n\t\tExploredMapCheckboxLocked: true\n`;
rules += civilianGarrisonRules;
let sequences = '';
let actors = '';
const footprintReport: object[] = [];
const parkingReport: object[] = [];
const incomeAssets: Record<string, { kind: string; income: number }> = {
  'soviet-district-bank': { kind: 'Bank', income: 25 },
  'soviet-oil-pumpjack': { kind: 'Oil Pump', income: 20 },
  'soviet-compact-refinery': { kind: 'Oil Refinery', income: 30 },
};
const tileCount = width * height;
const bin = Buffer.alloc(17 + tileCount * 6);
bin[0] = 2;
bin.writeUInt16LE(width, 1); bin.writeUInt16LE(height, 3);
bin.writeUInt32LE(17, 5); bin.writeUInt32LE(17 + tileCount * 3, 9); bin.writeUInt32LE(17 + tileCount * 4, 13);
let actorCount = 0;
function actor(type: string, u: number, v: number, owner = 'Neutral', name?: string) {
  actors += `\t${name ?? 'Actor' + actorCount++}: ${type}\n\t\tOwner: ${owner}\n\t\tLocation: ${coord(u, v)}\n`;
}
function spriteRule(id: string, filename: string, imageOffset: [number, number], body: string, z = 0) {
  if (body.includes('\tHealth:')) body += '\tHitShape:\n';
  rules += `${id.toUpperCase()}:\n\tAlwaysVisible:\n${body}\tRenderSprites:\n\t\tImage: ${id}\n\t\tPalette: terrain\n\tWithSpriteBody:\n\tBodyOrientation:\n\t\tQuantizedFacings: 1\n`;
  sequences += `${id}:\n\tidle:\n\t\tFilename: ${filename}\n\t\tLength: 1\n\t\tOffset: ${imageOffset.join(',')}\n\t\tZOffset: ${z}\n`;
}
const floorCache = new Map<string, string>();
for (let mu = 0; mu < width; mu++) {
  for (let mv = 0; mv < height; mv++) {
    const cx = Math.ceil(mv / 2) + mu;
    const cy = Math.floor(mv / 2) - mu;
    const u = cx - offset[0], v = cy - offset[1];
    const wet = v >= river.start && v < river.end;
    bin.writeUInt16LE(wet ? 1050 : 1000, 17 + (mu * height + mv) * 3);
    if (mu < bounds[0] || mu >= bounds[0] + bounds[2] || mv < bounds[1] || mv >= bounds[1] + bounds[3]) continue;
    const [px, py] = project(u, v);
    const data = Buffer.alloc(128 * 64 * 4);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 128; x++) {
        if (Math.abs((x + 0.5 - 64) / 64) + Math.abs((y + 0.5 - 32) / 32) >= 1) continue;
        const sx = px + x - 64, sy = py + y - 32;
        const [pu, pv] = unproject(sx + 0.5, sy + 0.5);
        const dst = (y * 128 + x) * 4;
        if (surfaceAt(pu, pv) !== 'outside' && sx >= 0 && sy >= 0 && sx < ground.info.width && sy < ground.info.height) {
          const src = (sy * ground.info.width + sx) * 4;
          data.set(ground.data.subarray(src, src + 4), dst);
        } else {
          const source = pv >= river.start && pv < river.end ? water : snow;
          const sw = source === water ? 128 : 32, sh = source === water ? 64 : 16;
          const src = ((y % sh) * sw + x % sw) * 4;
          data.set(source.subarray(src, src + 4), dst);
        }
      }
    }
    const hash = createHash('sha256').update(data).digest('hex');
    let id = floorCache.get(hash);
    if (!id) {
      id = `urban.floor.${floorCache.size}`;
      const filename = `urban/${id}.png`;
      files[filename] = await sharp(data, { raw: { width: 128, height: 64, channels: 4 } }).png().toBuffer();
      spriteRule(id, filename, [0, 0], '\tImmobile:\n\t\tOccupiesSpace: false\n', -4096);
      floorCache.set(hash, id);
    }
    actor(id, u, v);
  }
}

// Ground is cell-sliced only for this sandbox. Every building, prop, quay and bridge
// remains its own native actor: the preview is not installed as one background image.
let objectIndex = 0;
for (const stamp of manifest.stamps as ({ asset: string; at: [number, number] } & StampMask)[]) {
  if (stamp.clip) continue;
  const record = catalog.find(row => row.id === stamp.asset);
  assert(record);
  const anchorX = stamp.at[0] + record.ground_in_cutout[0];
  const anchorY = stamp.at[1] + record.ground_in_cutout[1];
  const [u, v] = unproject(anchorX, anchorY);
  let input = await readFile(resolve(root, record.output));
  if (stamp.quayEdge !== undefined) {
    const raw = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < raw.info.height; y++) for (let x = 0; x < raw.info.width; x++) {
      if (!keepStampPixel(stamp.at[0] + x, stamp.at[1] + y, stamp)) raw.data[(y * raw.info.width + x) * 4 + 3] = 0;
    }
    input = await sharp(raw.data, { raw: raw.info }).png().toBuffer();
  }
  const id = `urban.object.${objectIndex++}`;
  const filename = `urban/${id}.png`;
  files[filename] = input;
  const isBridge = stamp.asset === 'urban-stone-road-bridge';
  const isBuilding = buildings.some(building => building.asset === stamp.asset);
  let locationU = Math.round(u), locationV = Math.round(v);
  let centerU = locationU, centerV = locationV;
  let body = '\tImmobile:\n\t\tOccupiesSpace: false\n';
  if (isBridge) {
    locationV = 8; centerV = 9;
    body = '\tBuilding:\n\t\tDimensions: 1,3\n\t\tFootprint: = = =\n\tHealth:\n\t\tHP: 100000\n\tGroundLevelBridge:\n\t\tTerrainType: Clear\n\t\tType: UrbanDevelopmentBridge\n';
  } else if (isBuilding) {
    const planned = industrialFootprints[stamp.asset];
    const large = record.size[0] >= 150;
    const columns = planned?.width ?? (large ? 2 : 1);
    const rows = planned?.height ?? (large ? 2 : 1);
    if (planned) {
      locationU = planned.u; locationV = planned.v;
      centerU = locationU + (columns - 1) / 2;
      centerV = locationV + (rows - 1) / 2;
    } else if (large) { locationU--; locationV--; }
    const footprint = Array.from({ length: rows }, () => 'x'.repeat(columns)).join(' ');
    body = `\tBuilding:\n\t\tDimensions: ${columns},${rows}\n\t\tFootprint: ${footprint}\n${large && !planned ? '\t\tLocalCenterOffset: 0,724,0\n' : ''}\tHealth:\n\t\tHP: 100000\n\tTooltip:\n\t\tName: ${buildingNames[stamp.asset] ?? 'Civilian Building'}\n\tSelectable:\n\tSelectionDecorations:\n`;
    footprintReport.push({ asset: stamp.asset, location: cell(locationU, locationV), dimensions: [columns, rows], explicitIndustrialLayout: !!planned, provisional: true });
  }
  if (isBuilding) {
    const income = incomeAssets[stamp.asset];
    body += '\tTargetable:\n\t\tTargetTypes: Ground, Structure\n';
    body += `\tUrbanBuildingDetails:\n\t\tKind: ${buildingNames[stamp.asset] ?? income?.kind ?? 'Civilian Building'}\n`;
    if (!income) body += '\t\tNeighborhoodContributor: true\n' + civilianGarrisonInheritance;
    if (income) {
      body += `\tUrbanIncomeBuilding:\n\t\tCapacity: 6\n\t\tIncome: ${income.income}\n${income.kind === 'Bank' ? bankNeighborhoodRules : ''}\t\tIncomeMilliseconds: 5000\n\t\tCombatMilliseconds: 4000\n`;
      body += '\tWithIdleOverlay@URBAN-FLAG:\n\t\tImage: ctflag\n\t\tSequence: idle\n\t\tPalette: player\n\t\tIsPlayerPalette: true\n\t\tOffset: 0,724,0\n\t\tRequiresCondition: urban-occupied\n';
    }
  }
  if (record.category === 'parked-vehicle') {
    body = '\tImmobile:\n\t\tOccupiesSpace: true\n';
    parkingReport.push({ asset: stamp.asset, location: cell(locationU, locationV), dimensions: [1, 1] });
  }
  const [cx, cy] = project(centerU, centerV);
  const imageOffset: [number, number] = [record.size[0] / 2 - record.ground_in_cutout[0] + anchorX - cx, record.size[1] / 2 - record.ground_in_cutout[1] + anchorY - cy];
  if (isBuilding) {
    const flagOffset = `0,0,${Math.round(Math.max(0, record.size[1] / 2 - imageOffset[1] - 8) * 1448 / 64)}`;
    if (incomeAssets[stamp.asset]) body = body.replace('Offset: 0,724,0', `Offset: ${flagOffset}`);
    else body += `\tWithIdleOverlay@URBAN-FLAG:\n\t\tOffset: ${flagOffset}\n`;
  }
  spriteRule(id, filename, imageOffset, body);
  actor(id, locationU, locationV);
}
for (const [index, column] of crossings.entries()) {
  const base = index === 0 ? '2TNK' : 'Conscript';
  const id = `urban.probe.${index}`;
  rules += `${id.toUpperCase()}:\n\tInherits: ${base}\n\tRenderSprites:\n\t\tImage: ${index === 0 ? 'medium_tank' : 'conscript'}\n\tPlateauMovementProbe:\n\t\tLoweredCliffFoot: true\n\t\tCliffTop: ${coord(column, 5)}\n\t\tCliffBottom: ${coord(column, 14)}\n`;
  // The stock bases reference these inactive presentation/upgrade branches without
  // providers. Make their existing false state explicit for the isolated probes;
  // never override the stock actor or enable unavailable upgrades to satisfy lint.
  const inactive = index === 0
    ? ['ra2sprite', 'tdsprite', 'scrinsprite', 'voxel', 'gdiupg1', 'sovietparachute', 'notmobile']
    : ['voxel', 'rasprite', 'tdsprite', 'scrinsprite', 'hazmatsuits', 'disabled'];
  for (const condition of inactive) rules += `\tGrantCondition@URBAN-INACTIVE-${condition}:\n\t\tCondition: ${condition}\n\t\tRequiresCondition: false\n`;
  if (index === 1) rules += '\tUrbanInfantry:\n\t\tStrength: 1\n';
  actor(id, column, 5, 'Multi0');
}
// Map-local infantry variants: existing transports and global infantry rules are untouched.
for (const [name, parent, strength] of [['rifle', 'Conscript', 1], ['flame', 'Flamethrower', 3], ['rocket', 'rpg_soldier', 0]] as const) {
  rules += `URBAN.INFANTRY.${name.toUpperCase()}:\n\tInherits: ${parent}\n\tRenderSprites:\n\t\tImage: ${parent.toLowerCase()}\n\tUrbanInfantry:\n\t\tStrength: ${strength}\n\tAutoTarget:\n\t\tInitialStance: ReturnFire\n\t\tInitialStanceAI: ReturnFire\n`;
  rules += civilianGarrisoner;
  rules += `\tTooltipExtras:\n\t\tAttributes: Innenkampfstaerke ${strength}${strength === 0 ? ' (keine feindlichen Sturmangriffe)' : ''}\n`;
  if (name === 'flame') rules += '\t-FireWarheadsOnDeathCA:\n';
  for (const condition of ['voxel', 'rasprite', 'tdsprite', 'scrinsprite', 'hazmatsuits', 'disabled']) {
    rules += `\tGrantCondition@URBAN-INACTIVE-${condition}:\n\t\tCondition: ${condition}\n\t\tRequiresCondition: false\n`;
  }
}
for (let i = 0; i < 6; i++) actor('urban.infantry.rifle', 2 + i, 1, 'Multi0');
actor('urban.infantry.flame', 1, 3, 'Multi0');
actor('urban.infantry.flame', 1, 4, 'Multi0');
actor('urban.infantry.rocket', 1, 5, 'Multi0');
actor('mpspawn', 7, 3);
const yaml = `MapFormat: 12\nRequiresMod: ca\nTitle: Urban River Native Development Lab\nAuthor: YMCA\nTileset: RUBBERDUCK-TEMPERATE\nMapSize: ${width},${height}\nBounds: ${bounds.join(',')}\nVisibility: 0\nCategories: Development\nPlayers:\n\tPlayerReference@Neutral:\n\t\tName: Neutral\n\t\tOwnsWorld: True\n\t\tNonCombatant: True\n\t\tFaction: russia\n\tPlayerReference@Creeps:\n\t\tName: Creeps\n\t\tNonCombatant: True\n\t\tFaction: russia\n\tPlayerReference@Multi0:\n\t\tName: Multi0\n\t\tPlayable: True\n\t\tLockFaction: True\n\t\tFaction: russia\nActors:\n${actors}Rules: urban-rules.yaml\nSequences: urban-sequences.yaml\n`;
files['map.yaml'] = strToU8(yaml);
files['map.bin'] = bin;
files['urban-rules.yaml'] = strToU8(rules);
files['urban-sequences.yaml'] = strToU8(sequences);
files['map.png'] = await sharp(await readFile(resolve(art, 'river-study/urban-river-preview.png'))).resize({ width: 256 }).png().toBuffer();
await mkdir(dirname(out), { recursive: true });
await publish(out, zipSync(files, { level: 6, mtime: new Date(2000, 0, 1) }));
// User-facing exploration map: normal System map folder + Lobby visibility.
// Keep diagnostics in the hidden sibling, never commandeer the player's units.
const publicRules = rules.replace(/\tPlateauMovementProbe:\n(?:\t\t[^\n]*\n)+/g, '')
  .replace('ScreenshotTicks: 600', 'ScreenshotTicks: 0')
  .replace('Income: 25\n', 'Income: 25\n\t\tInitialDefenders: 2\n\t\tInitialDefenderActor: urban.infantry.rifle\n');
assert(!publicRules.includes('PlateauMovementProbe:'));
const publicFiles = { ...files,
  'map.yaml': strToU8(yaml.replace('Title: Urban River Native Development Lab', 'Title: [DEV] Soviet Winter City')
    .replace('Visibility: 0', 'Visibility: Lobby')
    .replace('Categories: Development', 'Categories: Development, Urban Warfare')),
  'map.png': files['map.png'],
  'urban-rules.yaml': strToU8(publicRules),
};
await mkdir(dirname(publicOut), { recursive: true });
await publish(publicOut, zipSync(publicFiles, { level: 6, mtime: new Date(2000, 0, 1) }));
const occupationFiles = { ...files,
  'map.yaml': strToU8(yaml.replace('Urban River Native Development Lab', 'Urban Occupation Acceptance Lab')
    .replace('Name: Creeps\n', 'Name: Creeps\n\t\tEnemies: Multi0\n')
    .replace('Name: Multi0\n', 'Name: Multi0\n\t\tEnemies: Creeps\n')),
  'urban-rules.yaml': strToU8(rules.replace('World:\n', 'World:\n\tUrbanOccupationProbe:\n').replace('ScreenshotTicks: 600', 'ScreenshotTicks: 1200')
    .replaceAll('InitialStance: ReturnFire', 'InitialStance: HoldFire')
    .replaceAll('InitialStanceAI: ReturnFire', 'InitialStanceAI: HoldFire')
    .replace(/^(URBAN\.PROBE\.\d+:\n)/gm, '$1\tAutoTarget:\n\t\tInitialStance: HoldFire\n\t\tInitialStanceAI: HoldFire\n') +
    'URBAN.EXIT-BLOCKER:\n\tInherits: URBAN.PROBE.0\n\t-PlateauMovementProbe:\n\tAutoTarget:\n\t\tInitialStance: HoldFire\n\t\tInitialStanceAI: HoldFire\n'),
};
await publish(resolve(root, 'mods/ca/development-maps/urban-occupation-lab.oramap'), zipSync(occupationFiles, { level: 6, mtime: new Date(2000, 0, 1) }));
await writeFile(resolve(art, 'river-study/native-map-report.json'), JSON.stringify({
  status: 'Native sandbox package; runtime acceptance must be run separately', map: out.slice(root.length + 1).replaceAll('\\', '/'),
  groundLayerSha256: createHash('sha256').update(await readFile(resolve(art, 'river-study/ground-layer.png'))).digest('hex'),
  catalogSha256: createHash('sha256').update(await readFile(resolve(art, 'cutout-catalog.json'))).digest('hex'),
  mapSize: [width, height], bounds, nativeOffset: offset, floorVariants: floorCache.size, actors: actorCount,
  bridges: crossings.map(u => ({ location: cell(u, 8), dimensions: [1, 3], terrain: 'Clear', underlyingWaterRetained: true })),
  buildings: footprintReport, parkedVehicles: parkingReport,
  occupation: { buildings: incomeAssets, capacityPerSide: 6, combatMilliseconds: 4000, incomeMilliseconds: 5000, rifleStrength: 1, flameStrength: 3, rocketStrength: 0, balance: 'prototype' },
  publicMap: publicOut.slice(root.length + 1).replaceAll('\\', '/'),
  limitations: ['Coarse provisional building footprints', 'Ground decoration actors are a development adapter, not a production tileset', 'Prototype flat income and deterministic interior casualties; no bank neighborhood multiplier or interior kill XP', 'Movement probes exercise both crossing axes; full unit classes and bridge destruction remain untested'],
}, null, 2) + '\n');
console.log(out);
console.log(publicOut);
