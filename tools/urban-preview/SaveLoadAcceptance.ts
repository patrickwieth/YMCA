import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { access, copyFile, mkdir, mkdtemp, readFile, readdir, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..'), engine = join(root, 'engine');
const map = resolve(process.argv[2] ?? join(root, 'mods/ca/maps/urban-generated-8-00000001.oramap'));
const cli = join(here, 'node_modules/tsx/dist/cli.mjs');
const { stdout: recordingOutput, stderr: recordingErrors } = await promisify(execFile)(process.execPath,
  [cli, join(here, 'NativeAcceptance.ts'), '--save-load', '--generated', map], { cwd: here, maxBuffer: 4 * 1024 * 1024 });
process.stdout.write(recordingOutput); process.stderr.write(recordingErrors);
const reportRoot = join(root, 'art-source/urban-warfare/generated/native');
const evidencePrefix = 'urban-save-load-' + basename(map).replace(/\.oramap$/, '');
const record = JSON.parse(await readFile(join(reportRoot, 'urban-save-' + basename(map).replace(/\.oramap$/, '') + '-acceptance.json'), 'utf8'));
assert(record.passed && record.gameSavePath && record.savedMapPath && record.saveStatePath);
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const save = await readFile(record.gameSavePath), snapshot = await readFile(record.savedMapPath);
assert.equal(save.readInt32LE(save.length - 4), -2, 'Save must have a complete native footer');
await mkdir(join(tmpdir(), 'ymca-ui-probes'), { recursive: true });
const output = await mkdtemp(join(tmpdir(), 'ymca-ui-probes/urban-save-'));
const support = join(output, 'support');
const version = basename(dirname(record.gameSavePath));
const saveDirectory = join(support, 'Saves/ca', version);
const mapDirectory = join(support, 'maps/ca/saved-generated');
await mkdir(saveDirectory, { recursive: true }); await mkdir(mapDirectory, { recursive: true });
await mkdir(join(support, 'Logs'), { recursive: true });
// Intentionally copy ONLY the save, its retained hidden snapshot and expected
// state. No original generated-map folder, settings, cache or source fixture.
await writeFile(join(saveDirectory, basename(record.gameSavePath)), save);
await writeFile(join(mapDirectory, basename(record.savedMapPath)), snapshot);
await copyFile(record.saveStatePath, join(support, 'Logs/urban-save-state.txt'));
const content = join(process.env.APPDATA ?? '', 'OpenRA/Content'); await access(content);
await symlink(content, join(support, 'Content'), process.platform === 'win32' ? 'junction' : 'dir');
const stdout = createWriteStream(join(output, 'stdout.log')), stderr = createWriteStream(join(output, 'stderr.log'));
const child = spawn(join(engine, 'bin/OpenRA.exe'), [
  'Game.Mod=ca', `Engine.EngineDir=${engine}`, `Engine.ModSearchPaths=${root}/mods,${engine}/mods`, `Engine.SupportDir=${support}`,
  'Game.FetchNews=false', 'Game.AllowDownloading=false', 'Game.ViewportEdgeScroll=false', 'Game.SelectionTooltip=true',
  'Graphics.Mode=Windowed', 'Graphics.WindowedSize=1600,1000', 'Graphics.UIScale=1', 'Graphics.CapFramerate=true', 'Graphics.MaxFramerate=30',
  'Sound.SoundVolume=0', 'Sound.MusicVolume=0',
], { cwd: root, env: { ...process.env, YMCA_SKIRMISH_UI_PROBE: output, YMCA_URBAN_SAVE_LOAD: basename(record.gameSavePath) }, stdio: ['ignore', 'pipe', 'pipe'] });
child.stdout.pipe(stdout); child.stderr.pipe(stderr);
let spawnError: Error | undefined; child.on('error', e => { spawnError = e; });
async function filesBelow(path: string): Promise<string[]> {
  const entries = await readdir(path, { withFileTypes: true }).catch(() => []);
  return (await Promise.all(entries.map(async e => e.isDirectory() ? filesBelow(join(path, e.name)) : [join(path, e.name)]))).flat();
}
console.log(`Cold save restore: ${support}`);
let complete = false;
try {
  const deadline = Date.now() + 240_000;
  while (Date.now() < deadline) {
    if (spawnError) throw spawnError;
    const logs = (await filesBelow(join(support, 'Logs'))).filter(p => /(?:debug|sync|exception[^/]*)\.log$/.test(p.replaceAll('\\', '/')));
    const text = (await Promise.all(logs.map(p => readFile(p, 'utf8').catch(() => '')))).join('\n');
    assert(!text.includes('SAVELOAD FAIL:') && !text.includes('Out of sync'), `Restore failed; inspect ${output}`);
    const shots = (await filesBelow(join(support, 'Screenshots'))).filter(p => p.endsWith('.png')).sort();
    const shot = shots.length ? await readFile(shots.at(-1)!).catch(() => Buffer.alloc(0)) : Buffer.alloc(0);
    if (text.includes('SAVELOAD PASS') && shot.subarray(-8).equals(Buffer.from([73, 69, 78, 68, 174, 66, 96, 130]))) {
      const launch = await readFile(join(output, 'results.txt'), 'utf8');
      assert(launch.includes('SAVELOAD COLD MAP'), 'Loader must verify hidden retained snapshot classification/path');
      await writeFile(join(reportRoot, evidencePrefix + '-city.png'), shot);
      await writeFile(join(reportRoot, evidencePrefix + '-acceptance.json'), JSON.stringify({
        passed: true, coldProcess: true, originalMapInstalled: false, output, mapSource: map,
        gameSaveSha256: sha(save), retainedMapSha256: sha(snapshot),
        engineGameSha256: record.engineGameSha256, modCaSha256: record.modCaSha256, modAsSha256: record.modAsSha256,
        checks: text.split(/\r?\n/).filter(s => s.startsWith('SAVELOAD ')),
        scope: 'Native single-player save, process restart into fresh support, hidden persistent map recovery, occupied ordinary house and active interior encounter restored, deadline/cash/actor identities retained, battle resolves and evacuation works. Not multiplayer save or reconnect.',
      }, null, 2) + '\n');
      complete = true; console.log('PASS: cold native save restore, occupied house and in-flight interior combat'); break;
    }
    assert(child.exitCode === null, `Restore process exited ${child.exitCode}; inspect ${output}`);
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert(complete, `Cold restore timed out; inspect ${output}`);
} finally {
  if (child.exitCode === null) child.kill();
  stdout.end(); stderr.end();
}
