import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { access, mkdir, mkdtemp, readFile, readdir, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { fileURLToPath } from 'node:url';
import { cityPoint, type CityPlan } from './CityGenerator.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const occupation = process.argv.includes('--occupation');
const saveLoad = process.argv.includes('--save-load');
const soak = process.argv.includes('--soak');
const profile = process.argv.includes('--profile');
assert(!profile || soak, '--profile requires --soak');
const focusIndex = process.argv.indexOf('--focus');
const focus = focusIndex < 0 ? undefined : process.argv[focusIndex + 1];
assert(focusIndex < 0 || (focus && /^[a-z0-9-]+$/.test(focus)), '--focus requires an asset ID');
const viewIndex = process.argv.indexOf('--view');
const view = viewIndex < 0 ? undefined : process.argv[viewIndex + 1]?.split(',').map(Number);
assert(viewIndex < 0 || (view?.length === 2 && view.every(n => Number.isInteger(n) && n >= 0)), '--view requires logical u,v');
assert(!(view && focus), '--view and --focus are mutually exclusive');
const zoomIndex = process.argv.indexOf('--zoom');
const zoom = zoomIndex < 0 ? undefined : Number(process.argv[zoomIndex + 1]);
assert(zoom === undefined || (Number.isFinite(zoom) && zoom >= .15 && zoom <= 2), '--zoom requires .15–2');
const detail = process.argv.includes('--detail') || !!focus || !!view || zoom !== undefined;
const replayIndex = process.argv.indexOf('--replay');
const replay = replayIndex < 0 ? undefined : process.argv[replayIndex + 1];
assert(replayIndex < 0 || (soak && replay), '--replay requires --soak and a recording path');
const soakTicksIndex = process.argv.indexOf('--soak-ticks');
const soakTicks = soakTicksIndex < 0 ? 3000 : Number(process.argv[soakTicksIndex + 1]);
assert(soakTicksIndex < 0 || soak, '--soak-ticks requires --soak');
assert(Number.isInteger(soakTicks) && soakTicks >= 1000 && soakTicks <= 30000 && soakTicks % 500 === 0,
  '--soak-ticks must be 1000–30000 in multiples of 500');
const generatedIndex = process.argv.indexOf('--generated');
const generated = generatedIndex < 0 ? undefined : process.argv[generatedIndex + 1];
assert(generatedIndex < 0 || generated, '--generated requires a diagnostic map path');
assert(!saveLoad || (generated && !soak && !occupation && !detail && !replay), '--save-load requires an uninstrumented generated map');
assert(!detail || (generated && !soak && !occupation), '--detail requires a generated diagnostic map');
assert(!soak || (generated && !occupation), '--soak requires --generated with a public city package');
const positional = process.argv.slice(2).filter((arg, i, args) => arg !== '--zoom' && (i === 0 || args[i - 1] !== '--zoom') && arg !== '--occupation' && arg !== '--save-load' && arg !== '--profile' && arg !== '--soak' && arg !== '--detail' && arg !== '--soak-ticks' && arg !== '--replay' && arg !== '--focus' && arg !== '--view' && arg !== '--generated' && (i === 0 || (args[i - 1] !== '--generated' && args[i - 1] !== '--soak-ticks' && args[i - 1] !== '--replay' && args[i - 1] !== '--view' && args[i - 1] !== '--focus')));
const engine = resolve(positional[0] ?? join(root, 'engine'));
const content = positional[1] ?? join(process.env.APPDATA ?? '', 'OpenRA/Content');
const mapName = occupation && generated ? 'occupation-' + basename(generated) : replay && generated ? 'urban-replay-' + basename(generated).replace(/^urban-soak-/, '') : generated ? (saveLoad ? 'urban-save-' + basename(generated) : soak ? (profile ? `urban-profile-${soakTicks}-` : soakTicks === 3000 ? 'urban-soak-' : `urban-soak-${soakTicks}-`) + basename(generated).replace('urban-generated-', '') : (view ? `view-${view.join('-')}-` : focus ? `focus-${focus}-` : detail ? 'detail-' : '') + basename(generated)) : occupation ? 'urban-occupation-lab.oramap' : 'urban-river-lab.oramap';
const mapSource = generated ? resolve(generated) : join(root, 'mods/ca/development-maps', mapName);
const sourceArchive = await readFile(mapSource);
const generatedPlan = generated ? JSON.parse(new TextDecoder().decode(unzipSync(sourceArchive)['urban-plan.json'])) : undefined;
const accessProbes: { id: string }[] = generated ? JSON.parse(new TextDecoder().decode(unzipSync(sourceArchive)['urban-access-probes.json'] ?? strToU8('[]'))) : [];
const probeNames: string[] = generatedPlan ? [...generatedPlan.crossings.map((_: number, i: number) => `urban.generated.probe.${i}`), ...(generatedPlan.services ?? []).flatMap((_: unknown, i: number) => [0, 1].map(lane => `urban.generated.service-probe.${i}.${lane}`)), ...accessProbes.map(p => p.id)] : ['urban.probe.0', 'urban.probe.1'];
const evidenceName = generated ? mapName.replace(/\.oramap$/, '') + (zoom === undefined ? '' : `-zoom-${zoom}`) : occupation ? 'occupation' : 'native';
await access(join(engine, 'bin/OpenRA.exe'));
await access(content);
const support = await mkdtemp(join(tmpdir(), 'ymca-urban-acceptance-'));
await symlink(resolve(content), join(support, 'Content'), process.platform === 'win32' ? 'junction' : 'dir');
await mkdir(join(support, 'maps/ca/generated'), { recursive: true });
if (replay) {
  await access(replay);
  assert(new TextDecoder().decode(unzipSync(sourceArchive)['urban-rules.yaml']).includes('ExitAfterComplete: true'), 'Replay fixture must support graceful completion');
  // Intentionally install NO map. Native ReplayMapSupport must restore the
  // recording's embedded archive into this fresh support directory.
} else if (occupation && generated) {
  const files = unzipSync(sourceArchive);
  let rules = new TextDecoder().decode(files['urban-rules.yaml']);
  rules = rules.replace('World:\n','World:\n\tUrbanOccupationProbe:\n')
    .replaceAll('ScreenshotTicks: 0','ScreenshotTicks: 1200')
    .replaceAll('InitialStance: ReturnFire','InitialStance: HoldFire')
    .replaceAll('InitialStanceAI: ReturnFire','InitialStanceAI: HoldFire');
  rules += 'URBAN.EXIT-BLOCKER:\n\tInherits: URBAN.PROBE.0\n\tAutoTarget:\n\t\tInitialStance: HoldFire\n\t\tInitialStanceAI: HoldFire\n';
  files['urban-rules.yaml'] = strToU8(rules);
  files['map.yaml'] = strToU8(new TextDecoder().decode(files['map.yaml'])
    .replace('Name: Creeps\n','Name: Creeps\n\t\tEnemies: Multi0\n')
    .replace('Name: Multi0\n','Name: Multi0\n\t\tEnemies: Creeps\n'));
  await writeFile(join(support, 'maps/ca/generated', mapName), zipSync(files, { mtime: new Date(2000,0,1) }));
} else if (saveLoad) {
  const files = unzipSync(sourceArchive);
  let rules = new TextDecoder().decode(files['urban-rules.yaml']);
  assert(!rules.includes('PlateauMovementProbe:') && rules.includes('UrbanSaveMapRetention:'), 'Save probe requires current public Urban rules');
  rules = rules.replace('World:\n', 'World:\n\tTerrainNetworkProbe:\n\t\tSinglePlayerSaveLoad: true\n')
    .replace('Player:\n', 'Player:\n\t-ConquestVictoryConditions:\n\t-CheckpointVictoryConditions:\n');
  files['urban-rules.yaml'] = strToU8(rules);
  files['map.yaml'] = strToU8(new TextDecoder().decode(files['map.yaml'])
    .replace(/^Title:.*$/m, 'Title: Urban Cold Save Load Acceptance')
    .replace('Visibility: Lobby', 'Visibility: 0')
    .replace('Name: Creeps\n', 'Name: Creeps\n\t\tEnemies: Multi0\n')
    .replace('Name: Multi0\n', 'Name: Multi0\n\t\tEnemies: Creeps\n'));
  await writeFile(join(support, 'maps/ca/generated', mapName), zipSync(files, { mtime: new Date(2000, 0, 1) }));
} else if (soak) {
  const files = unzipSync(sourceArchive);
  const rules = new TextDecoder().decode(files['urban-rules.yaml']);
  assert(!rules.includes('PlateauMovementProbe:') && !rules.includes('TerrainSoakProbe:'), 'Soak must use an uninstrumented public map');
  const logDirectory = join(tmpdir(), 'ymca-terrain-probes');
  await mkdir(logDirectory, { recursive: true });
  const logPath = join(logDirectory, createHash('sha256').update(support).digest('hex') + '.log').replaceAll('\\', '/');
  files['urban-rules.yaml'] = strToU8(rules.replace('World:\n', `World:\n\tTerrainSoakProbe:\n\t\tBotCount: ${generatedPlan.players}\n\t\tUrbanOverviewSize: ${generatedPlan.size}\n\t\tDurationTicks: ${soakTicks}\n\t\tExitAfterComplete: true\n\t\tResultPath: ${logPath}\n`));
  files['map.yaml'] = strToU8(new TextDecoder().decode(files['map.yaml']).replace('Visibility: Lobby', 'Visibility: 0'));
  await writeFile(join(support, 'maps/ca/generated', mapName), zipSync(files, { mtime: new Date(2000, 0, 1) }));
} else if (detail) {
  const files = unzipSync(sourceArchive);
  const rules = new TextDecoder().decode(files['urban-rules.yaml']);
  assert(rules.includes('ZoomScale: 0.2'), 'Expected generated overview camera');
  let cameraRules = rules.replace('ZoomScale: 0.2', `ZoomScale: ${zoom ?? (focus ? .8 : .55)}`);
  if (focus) {
    const plan = generatedPlan as CityPlan;
    const object = plan.objects.find(o => o.asset === focus);
    assert(object, `Asset not present in this generated seed: ${focus}`);
    const [u, v] = cityPoint(plan, object.u + Math.floor(object.width / 2), object.v + Math.floor(object.height / 2));
    cameraRules = cameraRules.replace(/(\tTerrainCalibrationView:\n)\t\tCenter: [^\n]+/, `$1\t\tCenter: ${u + plan.size / 2 + 8},${v - plan.size / 2}`);
  }
  if (view) {
    const plan = generatedPlan as CityPlan;
    assert(view.every(n => n < plan.size), 'View outside generated city');
    const [u, v] = cityPoint(plan, view[0], view[1]);
    cameraRules = cameraRules.replace(/(\tTerrainCalibrationView:\n)\t\tCenter: [^\n]+/, `$1\t\tCenter: ${u + plan.size / 2 + 8},${v - plan.size / 2}`);
  }
  files['urban-rules.yaml'] = strToU8(cameraRules);
  await writeFile(join(support, 'maps/ca/generated', mapName), zipSync(files, { mtime: new Date(2000, 0, 1) }));
} else await writeFile(join(support, 'maps/ca/generated', mapName), sourceArchive);
const args = [
  ...(profile ? ['Debug.EnableSimulationPerfLogging=true', 'Debug.LongTickThresholdMs=1'] : []),
  'Game.Mod=ca', `Engine.EngineDir=${engine}`, `Engine.ModSearchPaths=${root}/mods,${engine}/mods`,
  `Engine.SupportDir=${support}`, replay ? `Launch.Replay=${resolve(replay)}` : `Launch.Map=${mapName}`, 'PlayerType.Multi0=Human',
  'PlayerFaction.Multi0=russia', 'SpawnPoint.Multi0=1', 'Game.FetchNews=false', 'Game.AllowDownloading=false',
  'Game.ViewportEdgeScroll=false', 'Graphics.Mode=Windowed', 'Graphics.WindowedSize=1600,1000', 'Graphics.UIScale=1',
  'Game.SelectionTooltip=true', 'Graphics.CapFramerate=true', 'Graphics.MaxFramerate=30', 'Sound.SoundVolume=0', 'Sound.MusicVolume=0',
];
const stdout = createWriteStream(join(support, 'stdout.log'));
const stderr = createWriteStream(join(support, 'stderr.log'));
const child = spawn(join(engine, 'bin/OpenRA.exe'), args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
child.stdout.pipe(stdout); child.stderr.pipe(stderr);
console.log(`Isolated acceptance run: ${support}`);
let spawnError: Error | undefined;
child.on('error', error => { spawnError = error; });
async function filesBelow(path: string): Promise<string[]> {
  const entries = await readdir(path, { withFileTypes: true }).catch(() => []);
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(path, entry.name);
    if (entry.isDirectory()) files.push(...await filesBelow(full));
    else files.push(full);
  }
  return files;
}
let completed = false;
try {
  const deadline = Date.now() + (soak ? 120_000 + soakTicks * (replay ? Math.max(16, generatedPlan.players * 3) : 60) : 180_000);
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (spawnError) throw spawnError;
    const logs = await filesBelow(join(support, 'Logs'));
    const text = (await Promise.all(logs.map(path => readFile(path, 'utf8')))).join('\n');
    assert(!text.includes('Out of sync') && !text.includes('OutOfSyncException'), `Desync; inspect ${support}`);
    const passed = saveLoad ? text.includes('SAVELOAD SAVED') && text.includes('URBAN SAVE MAP retained') : soak ? text.includes(`SOAK COMPLETE ticks=${soakTicks} `) && (!replay || (text.includes('SOAK MODE replay=True') && text.includes('Restored replay map from embedded archive:'))) : probeNames.every(unit => [0, 1].every(leg => text.includes(`LOWERED MOVEMENT PASS ${unit}: leg ${leg},`)))
      && (!occupation || text.includes('URBAN OCCUPATION PASS: COMPLETE'));
    const shots = (await filesBelow(join(support, 'Screenshots'))).filter(path => path.endsWith('.png'));
    const screenshot = shots.length ? await readFile(shots[shots.length - 1]).catch(() => Buffer.alloc(0)) : Buffer.alloc(0);
    const screenshotReady = screenshot.subarray(-8).equals(Buffer.from([73, 69, 78, 68, 174, 66, 96, 130]));
    if (passed && (screenshotReady || saveLoad) && (!soak || child.exitCode === 0)) {
      const out = join(root, generated ? 'art-source/urban-warfare/generated/native' : 'art-source/urban-warfare/native-review');
      await mkdir(out, { recursive: true });
      if (screenshotReady) await writeFile(join(out, `${evidenceName}-city.png`), screenshot);
      const version = await readFile(join(engine, 'VERSION')).catch(() => Buffer.from('local build'));
      const declaredEngineVersion = version.toString(version[0] === 0xff && version[1] === 0xfe ? 'utf16le' : 'utf8').replace(/^\uFEFF/, '').trim();
      const replays: { path: string; sha256: string; bytes: number }[] = [];
      if (soak && !replay) {
        for (const path of (await filesBelow(join(support, 'Replays'))).filter(p => p.endsWith('.orarep'))) {
          const bytes = await readFile(path);
          assert(bytes.length > 8 && bytes.readInt32LE(bytes.length - 4) === -2, 'Replay footer missing: do not kill a successful recording before graceful shutdown');
          replays.push({ path, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length });
        }
        assert(replays.length > 0, 'Completed soak must produce a finalized recording');
      }
      const installedMapPath = replay ? mapSource : join(support, 'maps/ca/generated', mapName);
      const gameSavePath = saveLoad ? (await filesBelow(join(support, 'Saves'))).find(p => p.endsWith('.orasav')) : undefined;
      const savedMapPath = saveLoad ? (await filesBelow(join(support, 'maps/ca/saved-generated'))).find(p => p.endsWith('.oramap')) : undefined;
      if (saveLoad) {
        assert(gameSavePath && savedMapPath, 'Save and persistent map snapshot must both be present');
        const bytes = await readFile(gameSavePath);
        assert.equal(bytes.readInt32LE(bytes.length - 4), -2, 'Native save footer must be complete');
      }
      const result = {
        screenshotAvailable: screenshotReady,
        gameSavePath, savedMapPath, saveStatePath: saveLoad ? join(support, 'Logs/urban-save-state.txt') : undefined,
        supportDirectory: support, installedMapPath, replay: !!replay, replays, focusAsset: focus, viewPoint: view, cameraZoom: detail ? (zoom ?? (focus ? .8 : .55)) : undefined,
        passed: true, profilingEnabled: profile, measurementOnly: soak, durationTicks: soak ? soakTicks : undefined, cameraOnlyVariant: detail, accessProbeCount: accessProbes.length, declaredEngineVersion,
        engineGameSha256: createHash('sha256').update(await readFile(join(engine, 'bin/OpenRA.Game.dll'))).digest('hex'),
        modAsSha256: createHash('sha256').update(await readFile(join(engine, 'bin/OpenRA.Mods.AS.dll'))).digest('hex'),
        modCaSha256: createHash('sha256').update(await readFile(join(engine, 'bin/OpenRA.Mods.CA.dll'))).digest('hex'),
        sourceMapSha256: createHash('sha256').update(sourceArchive).digest('hex'),
        mapSha256: createHash('sha256').update(await readFile(installedMapPath)).digest('hex'),
        checks: text.split(/\r?\n/).filter(line => line.includes('URBAN OCCUPATION ') || line.includes('SAVELOAD ') || line.includes('URBAN SAVE MAP ') || line.includes('SOAK ') || (line.includes('LOWERED ') && probeNames.some(name => line.includes(name)))),
        scope: saveLoad ? 'Native save written with occupied house and active interior encounter; persistent map snapshot retained. Cold restore is verified separately by SaveLoadAcceptance.ts.' : replay ? `${soakTicks}-tick native replay in a clean support directory; embedded map restored by the native provider, no prepared-map installation or external downloads. Not network/reconnect/save-load acceptance.` : soak ? `${soakTicks}-tick observer run with all requested real bot clients, fixed whole-city overview; frame cadence, memory, construction/economy and combat counters recorded. Measurement completion is not a frame-rate, balance, garrison-AI or multiplayer acceptance gate.` : generated ? 'Generated native map loads; every inner-city bridge passes an outward-and-return movement probe, alternating tank/infantry. Each declared emergency forecourt also passes a tank round trip in both lanes. When present, alley fixtures constrain both planned and actual tank/infantry movement to the declared access corridor, outward and return. Not 8/12-client multiplayer, full economy, AI or performance acceptance.' : occupation ? 'Native occupation, income, four-second resolution, late arrivals, ties, zero strength, capacity, retreat, destruction cleanup, selected-building display and bridge routes. Not full multiplayer/balance acceptance.' : 'Native actor loading, screenshot and tank/infantry outward-and-return routes through the river layout. Not a full gameplay or footprint acceptance.',
      };
      await writeFile(join(out, generated ? `${evidenceName}-acceptance.json` : occupation ? 'occupation-acceptance.json' : 'acceptance.json'), JSON.stringify(result, null, 2) + '\n');
      if (saveLoad) console.log(`SAVE CREATED: ${gameSavePath}; native restore is still required`);
      else console.log(`${replay ? 'REPLAY COMPLETE' : soak ? 'SOAK MEASUREMENTS COMPLETE' : 'PASS'}: ${out}/${evidenceName}-city.png`);
      completed = true;
      break;
    }
    assert(child.exitCode === null || (soak && passed && child.exitCode === 0), `Game exited ${child.exitCode}; inspect ${support}`);
    assert(!text.includes('Failed to load rules for') && !text.includes('probe timed out'), `Native probe failed; inspect ${support}`);
  }
  if (!completed) throw new Error(`Native acceptance timed out; inspect ${support}`);
} finally {
  // Never touch an existing user game: terminate only the process created here.
  if (child.exitCode === null) child.kill();
  stdout.end(); stderr.end();
}
