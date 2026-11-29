import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { access, mkdir, mkdtemp, readFile, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const runtimeIndex = process.argv.indexOf('--runtime');
const runtime = runtimeIndex < 0 ? undefined : process.argv[runtimeIndex + 1];
assert(runtimeIndex < 0 || (Number.isInteger(Number(runtime)) && Number(runtime) >= 2 && Number(runtime) <= 16), '--runtime requires 2–16');
const gameplay = process.argv.includes('--gameplay') || !!runtime;
const generatedIndex = process.argv.indexOf('--generated');
const generated = generatedIndex < 0 ? undefined : process.argv[generatedIndex + 1];
assert(generatedIndex < 0 || generated === '8' || generated === '12', '--generated requires 8 or 12');
assert(!generated || !gameplay, 'Generated picker acceptance checks selection/lobby only; use native-test for generated gameplay diagnostics.');
const positional = process.argv.slice(2).filter((arg, i, args) => arg !== '--gameplay' && arg !== '--generated' && arg !== '--runtime' && (i === 0 || !['--generated', '--runtime'].includes(args[i - 1])));
const engine = resolve(positional[0] ?? join(root, 'engine'));
const content = positional[1] ?? join(process.env.APPDATA ?? '', 'OpenRA/Content');
await access(join(engine, 'bin/OpenRA.exe'));
await access(content);
const base = join(tmpdir(), 'ymca-ui-probes');
await mkdir(base, { recursive: true });
const output = await mkdtemp(join(base, 'urban-'));
const support = join(output, 'support');
await mkdir(support);
await symlink(resolve(content), join(support, 'Content'), process.platform === 'win32' ? 'junction' : 'dir');
const stdout = createWriteStream(join(output, 'stdout.log'));
const stderr = createWriteStream(join(output, 'stderr.log'));
const child = spawn(join(engine, 'bin/OpenRA.exe'), [
  'Game.Mod=ca', `Engine.EngineDir=${engine}`, `Engine.ModSearchPaths=${root}/mods,${engine}/mods`,
  `Engine.SupportDir=${support}`, 'Game.FetchNews=false', 'Game.AllowDownloading=false',
  'Graphics.Mode=Windowed', 'Graphics.WindowedSize=1600,1000', 'Graphics.UIScale=1',
  'Graphics.CapFramerate=true', 'Graphics.MaxFramerate=30', 'Sound.SoundVolume=0', 'Sound.MusicVolume=0',
], { cwd: root, env: { ...process.env, YMCA_SKIRMISH_UI_PROBE: output, YMCA_URBAN_PICKER_ONLY: '1', YMCA_URBAN_GAMEPLAY_PROBE: gameplay ? '1' : '0', YMCA_URBAN_GENERATED_PLAYERS: generated ?? '', YMCA_URBAN_RUNTIME_PLAYERS: runtime ?? '' }, stdio: ['ignore', 'pipe', 'pipe'] });
child.stdout.pipe(stdout); child.stderr.pipe(stderr);
let spawnError: Error | undefined;
child.on('error', error => { spawnError = error; });
console.log(`Actual menu acceptance: ${output}`);
let completed = false;
try {
  const deadline = Date.now() + (runtime ? 300_000 : 120_000);
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (spawnError) throw spawnError;
    const log = await readFile(join(output, 'results.txt'), 'utf8').catch(() => '');
    const names = ['urban-button', 'urban-chooser', 'urban-lobby', ...(gameplay ? ['urban-public-city'] : [])];
    const screenshots = await Promise.all(names.map(name => readFile(join(output, name + '.png')).catch(() => Buffer.alloc(0))));
    // Renderer capture is asynchronous: the log can arrive before the PNG is complete.
    const pngEnd = Buffer.from([73, 69, 78, 68, 174, 66, 96, 130]);
    if (log.includes('URBAN CHOOSER PASS:') && log.includes('URBAN LOBBY PASS:') && (!gameplay || log.includes('URBAN PUBLIC GAME PASS:')) && screenshots.every(image => image.subarray(-8).equals(pngEnd))) {
      const review = join(root, runtime ? `art-source/urban-warfare/generated/runtime-${runtime}` : generated ? `art-source/urban-warfare/generated/picker-${generated}` : 'art-source/urban-warfare/native-review');
      await mkdir(review, { recursive: true });
      for (const [index, name] of names.entries()) {
        await writeFile(join(review, name + '.png'), screenshots[index]);
      }
      if (runtime) await writeFile(join(review, 'urban-runtime.oramap'), await readFile(join(output, 'urban-runtime.oramap')));
      await writeFile(join(review, 'picker-acceptance.json'), JSON.stringify({ passed: true, checks: log.trim().split(/\r?\n/), scope: runtime ? 'Actual Urban preset card, player selector, native generation into a User map, registered replay/server recipe, lobby Start and regular world with bases and city. Not a full multiplayer/balance certification.' : gameplay ? 'Actual menu selection, lobby start, public city loaded with two enemy bank occupants and no diagnostic probes. Full combat tested separately.' : 'Actual menu callbacks, visible city thumbnail row and selected city UID in the skirmish lobby; not gameplay acceptance.' }, null, 2) + '\n');
      console.log(runtime ? 'PASS: Tactical > Urban > players > Generate > lobby > Start game' : 'PASS: Tactical > Urban Examples > city thumbnail > skirmish lobby');
      completed = true;
      break;
    }
    assert(child.exitCode === null, `Game exited ${child.exitCode}; inspect ${output}`);
  }
  assert(completed, `Menu probe timed out; inspect ${output}`);
} finally {
  if (child.exitCode === null) child.kill();
  stdout.end(); stderr.end();
}
