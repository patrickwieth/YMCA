import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { generateCity, waterAt, cityPoint, type CityPlan } from './CityGenerator.js';
const root = resolve('../..');
// Allow a fresh isolated build without touching a running user's binaries.
const engine = resolve(process.argv[2] ?? resolve(root, 'engine'));
const output = await mkdtemp(join(tmpdir(), 'ymca-urban-runtime-matrix-'));
const catalog = JSON.parse(await readFile(resolve(root, 'art-source/urban-warfare/cutout-catalog.json'), 'utf8'));
function run(players: number, seed: number, folder: string, exportMap: boolean) {
  const result = spawnSync(join(engine, 'bin/OpenRA.Utility.exe'), ['ca', '--debug-map-generator', folder, 'preset=urban', `players=${players}`, `seed=${seed}`, 'size=auto', 'validate-only=true', `export-map=${exportMap}`], {
    cwd: root, env: { ...process.env, ENGINE_DIR: engine, MOD_SEARCH_PATHS: `${root}/mods,${engine}/mods` }, encoding: 'utf8', timeout: 120_000,
  });
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert(result.stdout.includes(`Generated Urban seed ${seed}`), result.stdout);
}
for (let players = 2; players <= 16; players++) { run(players, 731, join(output, `plan-${players}`), false); console.log(`${players} players: native planner passed`); }
const regressionSeeds = [3189639203, 3598497569];
for (const players of [2, 3, 4]) for (const seed of regressionSeeds) {
  run(players, seed | 0, join(output, `income-regression-${players}-${seed}`), false);
  console.log(`${players} players: narrow-work-parcel seed ${seed} passed natively`);
}
const hashes: Record<string, string> = {};
for (const players of [3, 16]) {
  const seed = players === 3 ? -123455 : -123456;
  const first = join(output, `${players}-a`), second = join(output, `${players}-b`);
  run(players, seed, first, true); run(players, seed, second, true);
  const filename = `urban-${players}-${seed}.oramap`;
  const a = await readFile(join(first, filename)), b = await readFile(join(second, filename));
  assert.deepEqual(a, b, 'Native export must be byte-reproducible');
  const files = unzipSync(a);
  const names:Record<string,string>=JSON.parse(await readFile(resolve(root,'art-source/urban-warfare/building-names.json'),'utf8'));
  const rules=strFromU8(files['urban-rules.yaml']);
  const named=(rules.match(/^URBAN\.RUNTIME\.OBJECT\.\d+:\n(?:\t[^\n]*\n)*/gm) ?? []).filter(b=>b.includes('UrbanBuildingDetails:'));
  assert(named.length>0,'Expected native civilian buildings');
  for(const block of named) {
    const name=block.match(/\t\tName: ([^\n]+)/)?.[1];
    assert(name && Object.values(names).includes(name),'Native tooltips must use reviewed English names');
    assert(block.includes(`Kind: ${name}\n`));
  }
  const plan: CityPlan = JSON.parse(strFromU8(files['urban-plan.json']));
  assert.deepEqual(plan, generateCity(seed >>> 0, players, catalog), 'Managed runtime must use the same planner as development tools');
  const binary = Buffer.from(files['map.bin']);
  const width = binary.readUInt16LE(1), height = binary.readUInt16LE(3);
  for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
    const [u, v]: [number, number] = cityPoint(plan, Math.ceil(y / 2) + x - (plan.size / 2 + 8), Math.floor(y / 2) - x + plan.size / 2);
    assert.equal(binary.readUInt16LE(17 + (x * height + y) * 3) === 4501, waterAt(plan, u, v), 'Native terrain must follow the settlement-derived river, not the old fixed inset');
  }
  const expectedQuays = ((plan.riverReach[1] - plan.riverReach[0]) * 2 - plan.crossings.length * 2) * 2;
  assert.equal((strFromU8(files['map.yaml']).match(/: urban\.runtime\.quay\./g) ?? []).length, expectedQuays);
  assert.equal((strFromU8(files['map.yaml']).match(/Playable: True/g) ?? []).length, players);
  assert(!strFromU8(files['urban-rules.yaml']).includes('PlateauMovementProbe:'));
  assert(!strFromU8(files['urban-rules.yaml']).includes('TerrainNetworkProbe:'));
  assert(strFromU8(files['urban-rules.yaml']).includes('UrbanSaveMapRetention:'));
  hashes[`${players}P`] = createHash('sha256').update(a).digest('hex');
  console.log(`${players} players: native/TypeScript layout parity and identical exports passed`);
}
// Review pictures must represent the regular renderer, not a richer CLI-only
// composition. Compare native ground pixels including markings in both axes.
const groundParity: Record<string, number> = {};
for (const [players, seed] of [[8, 1], [12, 42]]) {
  const folder = join(output, `ground-${players}`);
  run(players, seed, folder, true);
  const native = unzipSync(await readFile(join(folder, `urban-${players}-${seed}.oramap`)));
  const fixture = unzipSync(await readFile(resolve(root, `mods/ca/maps/urban-generated-${players}-${seed.toString(16).padStart(8, '0')}.oramap`)));
  assert.deepEqual(JSON.parse(strFromU8(native['urban-plan.json'])), JSON.parse(strFromU8(fixture['urban-plan.json'])));
  const nativeFloors = Object.keys(native).filter(name => /^art\/urban\.runtime\.floor\.\d+\.png$/.test(name));
  const fixtureFloors = Object.keys(fixture).filter(name => /urban\.generated\.floor\.\d+\.png$/.test(name));
  assert.equal(nativeFloors.length, fixtureFloors.length, 'Native and review ground must have identical chunk coverage');
  for (let i = 0; i < nativeFloors.length; i++) {
    const expected = fixtureFloors.find(name => name.endsWith(`.floor.${i}.png`))!;
    const actualPixels = await sharp(native[`art/urban.runtime.floor.${i}.png`]).ensureAlpha().raw().toBuffer();
    const expectedPixels = await sharp(fixture[expected]).ensureAlpha().raw().toBuffer();
    assert.equal(createHash('sha256').update(actualPixels).digest('hex'), createHash('sha256').update(expectedPixels).digest('hex'),
      `Ground pixels differ: ${players}P seed ${seed}, chunk ${i}`);
  }
  groundParity[`${players}P seed ${seed}`] = nativeFloors.length;
  console.log(`${players} players: all ${nativeFloors.length} ground sprites match review pixels exactly`);
}
const review = resolve(root, 'art-source/urban-warfare/generated/runtime-matrix');
await mkdir(review, { recursive: true });
await writeFile(join(review, 'acceptance.json'), JSON.stringify({ passed: true, output, narrowWorkParcelRegressionSeeds: regressionSeeds, nativePlayerCounts: Array.from({ length: 15 }, (_, i) => i + 2), deterministicArchiveHashes: hashes, groundPixelParity: groundParity, scope: 'Native embedded planner for 2–16; exact layout parity with TypeScript and two byte-identical exports each for 3 and 16 players, signed seeds -123455 (reflected 3P) and -123456 (16P), including native water/quay parity. UI/game-start evidence is separate.' }, null, 2) + '\n');
