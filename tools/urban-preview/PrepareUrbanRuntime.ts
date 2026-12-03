import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import ts from 'typescript';
import { strToU8, unzipSync, zipSync } from 'fflate';

const root = resolve('../..');
const catalog = JSON.parse(await readFile(resolve(root, 'art-source/urban-warfare/cutout-catalog.json'), 'utf8'));
const files: Record<string, Uint8Array> = {};
const source = await readFile('CityGenerator.ts', 'utf8');
// Trusted, embedded code only. The shipped game interprets this with bounded Jint;
// it never launches node/npm or accepts script text from a lobby recipe.
const waveSource = await readFile('NeighborhoodWave.ts', 'utf8');
const compile = (text: string) => ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
// One fixed, bundled pure module. No filesystem/dynamic module loading in Jint.
const plannerParts = compile(source).split('require("./NeighborhoodWave.js")');
if (plannerParts.length !== 2) throw new Error('Expected exactly one static neighbourhood-wave import');
files['planner.js'] = strToU8(`var urbanWaveExports = {};\n(function(exports) {\n${compile(waveSource)}\n})(urbanWaveExports);\n${plannerParts.join('urbanWaveExports')}`);
files['catalog.json'] = strToU8(JSON.stringify(catalog));
files['building-names.json'] = await readFile(resolve(root, 'art-source/urban-warfare/building-names.json'));
for (const cut of catalog) {
  const original = await readFile(resolve(root, cut.output));
  files[`art/${cut.id}.png`] = original;
  if (['building', 'building-group', 'courtyard', 'courtyard-detail', 'river-prop', 'service-vehicle', 'park-furniture'].includes(cut.category)) files[`art/${cut.id}.mirror.png`] = await sharp(original).flop().png().toBuffer();
}
const samples: Record<string, { width: number; height: number }> = {};
async function sample(name: string, path: string, crop?: { left: number; top: number; width: number; height: number }) {
  let image = sharp(await readFile(resolve(root, path)));
  if (crop) image = image.extract(crop);
  const raw = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  files[`samples/${name}.rgba`] = raw.data;
  samples[name] = { width: raw.info.width, height: raw.info.height };
}
await sample('snow', 'art-source/urban-warfare/road-core/snow-from-sand.png', { left: 48, top: 24, width: 32, height: 16 });
await sample('water', 'mods/ca/bits/terrain/rubberduck/water_v01.png', { left: 320, top: 160, width: 128, height: 64 });
await sample('asphalt', 'mods/ca/bits/misc/buildings/Isometric_pixel_art_...-836660322-0.png', { left: 113, top: 113, width: 8, height: 8 });
await sample('asphalt-repair', 'mods/ca/bits/misc/buildings/Isometric_pixel_art_...-836660322-0.png', { left: 139, top: 100, width: 1, height: 1 });
await sample('dirt', 'mods/ca/bits/terrain/rubberduck/dirt_a_base.png', { left: 48, top: 24, width: 32, height: 16 });
await sample('farm-earth', 'mods/ca/bits/terrain/rubberduck/dirt_a_base.png', { left: 0, top: 0, width: 128, height: 64 });
await sample('farm-earth-alt', 'mods/ca/bits/terrain/rubberduck/dirt_a_base.png', { left: 256, top: 0, width: 128, height: 64 });
await sample('yard', 'art-source/urban-warfare/cutouts/urban-ground-quay-paving.png');
await sample('paving', 'mods/ca/bits/misc/buildings/__Isometric_pixel_ar...-896650355-0.png');
for (const name of ['dirt-fall', 'dirt-rise', 'civic-paving', 'quay-paving'])
  await sample(name, `art-source/urban-warfare/cutouts/urban-ground-${name}.png`);
for (const style of ['footpath', 'alley']) for (let mask = 0; mask < 16; mask++) {
  const name = `${style}-${mask.toString(16).padStart(2, '0')}`;
  await sample(name, `art-source/urban-warfare/path-kit/${name}.png`);
}
files['path-kit-provenance.json'] = await readFile(resolve(root, 'art-source/urban-warfare/path-kit/provenance.json'));
files['samples.json'] = strToU8(JSON.stringify(samples));
const prototype = unzipSync(await readFile(resolve(root, 'mods/ca/maps/soviet-winter-city-dev.oramap')));
const units = new TextDecoder().decode(prototype['urban-rules.yaml']).match(/^URBAN\.(?:INFANTRY|PROBE)\.[^\n]+:\n(?:\t[^\n]*\n)*/gm);
if (units?.length !== 5) throw new Error('Missing reviewed urban unit rules');
let localUnits = units.join('').replace(/^(URBAN\.PROBE\.1:\n\tInherits:[^\n]*\n)/gm, '$1\t-Buildable:\n');
for (const [type, name] of [['RIFLE', 'Urban Rifle Infantry'], ['FLAME', 'Urban Assault Flamethrower'], ['ROCKET', 'Urban Rocket Infantry']])
  localUnits = localUnits.replace(new RegExp(`(URBAN\\.INFANTRY\\.${type}:\\n\\tInherits:[^\\n]*\\n)`), `$1\tTooltip:\n\t\tName: ${name}\n`);
files['units.yaml'] = strToU8(localUnits);
const { civilianGarrisonRules, civilianBotRules, bankNeighborhoodRules } = await import('./UrbanGarrisons.js');
files['garrisons.yaml'] = strToU8(civilianGarrisonRules);
files['bot-player.yaml'] = strToU8(civilianBotRules);
files['bank-neighborhood.yaml'] = strToU8(bankNeighborhoodRules);
files['art/winter-trees.pal'] = await readFile(resolve(root, 'mods/ca/bits/winter/winter.pal'));
for (const [index, source] of ['t01', 't03'].entries())
  files[`art/winter-tree-${index}.win`] = await readFile(resolve(root, `mods/ca/bits/winter/${source}.win`));
const nativeSources: Record<string, string> = {};
for (const file of ['UrbanCityRuntime.cs', 'UrbanCityExporter.cs']) nativeSources[file] = createHash('sha256').update(await readFile(resolve(root, 'OpenRA.Mods.CA/MapGeneration', file))).digest('hex');
const terrainSources: Record<string, string> = {};
for (const file of ['art-source/urban-warfare/building-names.json', 'mods/ca/bits/terrain/rubberduck/urban_water_base.png', 'mods/ca/bits/terrain/rubberduck/water_marker_v01.png',
  'mods/ca/bits/terrain/rubberduck/urban_snow_base.png', 'mods/ca/tilesets/rubberduck-temperate.yaml', 'tools/urban-preview/PrepareCityAssets.ts', 'tools/urban-preview/UrbanGarrisons.ts'])
  terrainSources[file] = createHash('sha256').update(await readFile(resolve(root, file))).digest('hex');
files['provenance.json'] = strToU8(JSON.stringify({ version: 1, terrainSources, waveSha256: createHash('sha256').update(waveSource).digest('hex'), prepareSha256: createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'), nativeSources, sourceSha256: createHash('sha256').update(source).digest('hex'), catalogSha256: createHash('sha256').update(files['catalog.json']).digest('hex') }));
const output = resolve(root, 'OpenRA.Mods.CA/MapGeneration/UrbanRuntime/kit.zip');
await mkdir(resolve(output, '..'), { recursive: true });
await writeFile(output, zipSync(files, { level: 6, mtime: new Date(2000, 0, 1) }));
console.log(output);
