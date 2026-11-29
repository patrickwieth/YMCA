import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { unzipSync, strFromU8 } from 'fflate';
import { isRoad, isWater } from './RiverLayout.js';
import { props } from './UrbanDetails.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const files = unzipSync(await readFile(resolve(root, 'mods/ca/development-maps/urban-river-lab.oramap')));
const yaml = strFromU8(files['map.yaml']);
const rules = strFromU8(files['urban-rules.yaml']);
const sequences = strFromU8(files['urban-sequences.yaml']);
const bin = Buffer.from(files['map.bin']);
const report = JSON.parse(await readFile(resolve(root, 'art-source/urban-warfare/river-study/native-map-report.json'), 'utf8'));

test('native lab is isolated and carries all per-actor art within its package', () => {
  assert.match(yaml, /^Visibility: 0$/m);
  assert.match(yaml, /^Categories: Development$/m);
  assert.match(yaml, /^Tileset: RUBBERDUCK-TEMPERATE$/m);
  for (const match of sequences.matchAll(/Filename: (.+)/g)) {
    assert(match[1].startsWith('urban/'));
    assert(files[match[1]], match[1]);
  }
  assert.equal((rules.match(/GroundLevelBridge:/g) ?? []).length, 2);
  assert.equal((rules.match(/GarrisonType: UrbanCivilian/g) ?? []).length, 3);
  assert(!rules.includes('Capturable:'));
});

test('native binary keeps the river water, relying on bridge actors for passage', () => {
  assert.equal(bin[0], 2);
  const width = bin.readUInt16LE(1), height = bin.readUInt16LE(3), tiles = bin.readUInt32LE(5);
  assert.equal(bin.length, 17 + width * height * 6);
  for (const bridge of report.bridges) {
    const [x, y] = bridge.location;
    // Bridge begins on the far bank and covers both genuinely water-typed cells.
    for (const delta of [1, 2]) {
      const mv = x + y + delta;
      const mu = (x - y - delta - (mv & 1)) / 2;
      assert.equal(bin.readUInt16LE(tiles + (mu * height + mv) * 3), 1050);
    }
  }
});

test('native package is current with respect to the source catalog and ground layer', async () => {
  for (const [path, expected] of [
    ['art-source/urban-warfare/river-study/ground-layer.png', report.groundLayerSha256],
    ['art-source/urban-warfare/cutout-catalog.json', report.catalogSha256],
  ]) {
    assert.equal(createHash('sha256').update(await readFile(resolve(root, path))).digest('hex'), expected);
  }
});

test('development buildings have native occupied footprints, not only painted silhouettes', () => {
  assert(report.buildings.length >= 20);
  assert(report.buildings.every((building: { dimensions: number[] }) => building.dimensions.every(size => size >= 1)));
  assert.equal((rules.match(/PlateauMovementProbe:/g) ?? []).length, 2);
  assert.match(rules, /Inherits: 2TNK/);
  assert.match(rules, /Inherits: Conscript/);
  assert.match(rules, /GrantCondition@URBAN-INACTIVE-voxel:\n\t\tCondition: voxel\n\t\tRequiresCondition: false/);
  assert.match(rules, /Footprint: xx xx/);
  // Native sprite pixels are not WDist values: let WithSpriteBody supply mouse bounds.
  assert(!rules.includes('\tSelectable:\n\t\tBounds:'));
  const pump = report.buildings.find((building: { asset: string }) => building.asset === 'soviet-oil-pumpjack');
  assert.deepEqual(pump.dimensions, [1, 4]);
  assert(pump.explicitIndustrialLayout);
  assert.match(rules, /Dimensions: 1,4\n\t\tFootprint: x x x x/);
});

test('public city is in the System map folder and visible without automatic unit orders', async () => {
  assert.equal(report.publicMap, 'mods/ca/maps/soviet-winter-city-dev.oramap');
  const publicFiles = unzipSync(await readFile(resolve(root, report.publicMap)));
  const publicYaml = strFromU8(publicFiles['map.yaml']);
  const publicRules = strFromU8(publicFiles['urban-rules.yaml']);
  assert.match(await readFile(resolve(root, 'mods/ca/mod.yaml'), 'utf8'), /ca\|maps: System/);
  assert.match(publicYaml, /^Title: \[DEV\] Soviet Winter City$/m);
  assert.match(publicYaml, /^Visibility: Lobby$/m);
  assert.match(publicYaml, /^Categories: Development, Urban Warfare$/m);
  assert.deepEqual(publicFiles['map.png'], files['map.png'], 'The lobby must show the actual layout, not the map-type cover');
  assert(!publicRules.includes('PlateauMovementProbe:'));
  assert(!publicRules.includes('UrbanOccupationProbe:'));
  assert.match(publicRules, /InitialDefenders: 2\n\t\tInitialDefenderActor: urban.infantry.rifle/);
  assert.match(publicRules, /ScreenshotTicks: 0/);
  for (const [name, data] of Object.entries(files)) {
    if (!['map.yaml', 'urban-rules.yaml', 'map.png'].includes(name)) assert.deepEqual(publicFiles[name], data, name);
  }
});

test('income interiors and ordinary firing garrisons remain separate', () => {
  assert.equal((rules.match(/\n\tUrbanIncomeBuilding:/g) ?? []).length, 3);
  assert.equal((rules.match(/\n\tUrbanBuildingDetails:/g) ?? []).length, report.buildings.length);
  assert.equal((rules.match(/WithIdleOverlay@URBAN-FLAG:/g) ?? []).length, report.buildings.length + 1);
  assert.equal(report.occupation.capacityPerSide, 6);
  assert.equal(report.occupation.combatMilliseconds, 4000);
  assert.match(rules, /UrbanEvacuationOrders:/);
  for (const strength of [0, 1, 3]) assert(rules.includes(`UrbanInfantry:\n\t\tStrength: ${strength}`));
  assert(rules.includes('AttackOpenTopped:'));
  assert(rules.includes('Armaments: primary, secondary'));
  assert(!rules.includes('Armaments: mounted'));
  for (const block of rules.match(/^[^\s][^\n]*:\n(?:\t[^\n]*\n)*/gm) ?? [])
    if (block.includes('UrbanIncomeBuilding:')) assert(!block.includes('Inherits@URBAN-GARRISON:'));
  assert(!rules.includes('UrbanOccupationProbe:'));
});

test('parked vehicles occupy distinct native cells outside buildings and public routes', () => {
  const occupied = new Set<string>();
  for (const building of report.buildings) {
    for (let x = 0; x < building.dimensions[0]; x++) {
      for (let y = 0; y < building.dimensions[1]; y++) {
        occupied.add(`${building.location[0] + x},${building.location[1] + y}`);
      }
    }
  }
  assert(report.parkedVehicles.length >= 9);
  assert.equal((rules.match(/OccupiesSpace: true/g) ?? []).length, report.parkedVehicles.length);
  for (const parked of report.parkedVehicles) {
    const [x, y] = parked.location;
    const key = `${x},${y}`;
    assert(!occupied.has(key), `${parked.asset}: ${key}`);
    occupied.add(key);
    assert(!isRoad(x - report.nativeOffset[0], y - report.nativeOffset[1]));
    assert(!isWater(x - report.nativeOffset[0], y - report.nativeOffset[1]));
  }
  const vehicleAssets = new Set(report.parkedVehicles.map((vehicle: { asset: string }) => vehicle.asset));
  for (const prop of props.filter(prop => vehicleAssets.has(prop.asset))) {
    // Conservative parking reservation, not a claim about every elevated sprite pixel.
    for (const du of [-0.4, 0, 0.4]) for (const dv of [-0.32, 0, 0.32]) {
      assert(!isRoad(prop.u + du, prop.v + dv), prop.asset);
      assert(!isWater(prop.u + du, prop.v + dv), prop.asset);
    }
  }
});
