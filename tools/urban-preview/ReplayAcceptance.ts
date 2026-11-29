import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const referencePath = process.argv[2];
assert(referencePath, 'Usage: npm run replay-test -- <completed-soak-acceptance.json>');
interface SoakEvidence {
  passed: boolean; replay?: boolean; durationTicks: number; installedMapPath: string;
  engineGameSha256: string; modCaSha256: string; modAsSha256: string; mapSha256: string;
  replays: { path: string; sha256: string; bytes: number }[]; checks: string[];
}
const original: SoakEvidence = JSON.parse(await readFile(resolve(referencePath), 'utf8'));
assert(original.passed && !original.replay && original.replays?.length === 1, 'Need one finalized native recording, not an interrupted/old soak');
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
assert.equal(sha(await readFile(join(root, 'engine/bin/OpenRA.Game.dll'))), original.engineGameSha256, 'Replay must use the recorded engine build');
assert.equal(sha(await readFile(join(root, 'engine/bin/OpenRA.Mods.CA.dll'))), original.modCaSha256, 'Replay must use the recorded mod build');
assert.equal(sha(await readFile(join(root, 'engine/bin/OpenRA.Mods.AS.dll'))), original.modAsSha256, 'Replay must use the recorded garrison/plugin build');
assert.equal(sha(await readFile(original.installedMapPath)), original.mapSha256);
const recording = original.replays[0];
const bytes = await readFile(recording.path);
assert.equal(sha(bytes), recording.sha256);
assert.equal(bytes.readInt32LE(bytes.length - 4), -2, 'Recording must have a finalized metadata/archive footer');
const { stdout, stderr } = await promisify(execFile)(process.execPath, [
  join(here, 'node_modules/tsx/dist/cli.mjs'), join(here, 'NativeAcceptance.ts'),
  '--soak', '--soak-ticks', String(original.durationTicks), '--generated', original.installedMapPath,
  '--replay', recording.path,
], { cwd: here, maxBuffer: 4 * 1024 * 1024 });
process.stdout.write(stdout); process.stderr.write(stderr);
const name = 'urban-replay-' + basename(original.installedMapPath).replace(/^urban-soak-/, '').replace(/\.oramap$/, '');
const path = join(root, 'art-source/urban-warfare/generated/native', name + '-acceptance.json');
const replay: SoakEvidence = JSON.parse(await readFile(path, 'utf8'));
assert(replay.passed && replay.replay);
assert.equal(replay.mapSha256, original.mapSha256);
// Check every 500-tick gameplay sample, not just that playback opened.
// Frame timings and memory are intentionally excluded: replay is accelerated.
const gameplay = (evidence: SoakEvidence) => evidence.checks.filter(s => s.startsWith('SOAK BOT '));
assert(gameplay(original).length >= original.durationTicks / 500, 'Missing recorded gameplay samples');
assert.deepEqual(gameplay(replay), gameplay(original), 'Replay economy/combat/player states diverged');
await writeFile(path, JSON.stringify({ ...replay, deterministicPlayback: true,
  recordingSha256: recording.sha256, gameplaySamplesMatched: gameplay(original).length,
  scope: 'Native accelerated replay of the recorded bot-match segment, clean-support embedded-map restoration, all sampled per-player economy/combat/win states identical. No network, reconnect or save-load certification.',
}, null, 2) + '\n');
console.log(`PASS: ${original.durationTicks} replay ticks; ${gameplay(original).length} economy/combat samples identical`);
