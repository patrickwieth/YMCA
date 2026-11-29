import { createHash } from 'node:crypto';
import { readdir, readFile, mkdir, writeFile, stat, rm } from 'node:fs/promises';
import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp, { type OverlayOptions } from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = process.argv[2] ?? 'D:/SharedShitzens/src/openRA/retrodiffusion/city und village';
const out = resolve(root, 'art-source/urban-warfare/source-review');
const known: Record<string, string> = JSON.parse(await readFile(resolve(root, 'art-source/urban-warfare/source-hashes.json'), 'utf8'));
async function scan(directory: string): Promise<string[]> {
  const result: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) result.push(...await scan(path));
    else if (/\.png$/i.test(entry.name)) result.push(path);
  }
  return result;
}
const cutUses = new Map<string, string[]>();
for (const name of (await readdir(resolve(root, 'art-source/urban-warfare'))).filter(n => /^source-cuts.*\.json$/.test(n))) {
  const cuts: { id: string; source: string; repairs?: { source: string }[] }[] = JSON.parse(await readFile(resolve(root, 'art-source/urban-warfare', name), 'utf8'));
  for (const cut of cuts) for (const file of new Set([cut.source, ...(cut.repairs ?? []).map(r => r.source)]))
    cutUses.set(file, [...(cutUses.get(file) ?? []), cut.id]);
}
const rows = [];
for (const path of await scan(source)) {
  const bytes = await readFile(path);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const metadata = await sharp(bytes).metadata();
  rows.push({ path, sha256, width: metadata.width, height: metadata.height, modified: (await stat(path)).mtime.toISOString(), registeredHash: Object.values(known).includes(sha256), cutoutUses: cutUses.get(basename(path)) ?? [] });
}
rows.sort((a, b) => b.modified.localeCompare(a.modified) || a.path.localeCompare(b.path));
await mkdir(out, { recursive: true });
await writeFile(resolve(out, 'inventory.json'), JSON.stringify({ note: 'Unregistered does not necessarily mean newly added. Originals are read only. Contact sheets are review thumbnails, not game art.', files: rows }, null, 2) + '\n');
const candidates = rows.filter(row => !row.cutoutUses.length);
await writeFile(resolve(out, 'pending-source-order.json'), JSON.stringify(candidates, null, 2) + '\n');
// These numbered sheets are generated views of the current pending list, not
// original art. Remove stale pages when the pending list shrinks to zero.
for (const name of await readdir(out)) if (/^unregistered-\d+\.png$/.test(name)) await rm(resolve(out, name));
for (let page = 0; page * 16 < candidates.length; page++) {
  const batch = candidates.slice(page * 16, (page + 1) * 16);
  const layers: OverlayOptions[] = [];
  for (const [i, row] of batch.entries()) {
    const left = i % 4 * 320, top = Math.floor(i / 4) * 288;
    layers.push({ input: await sharp(row.path).resize(308, 252, { fit: 'inside', withoutEnlargement: true }).png().toBuffer(), left: left + 6, top: top + 28 });
    layers.push({ input: Buffer.from(`<svg width="320" height="28"><text x="8" y="20" fill="white" font-size="16">${page * 16 + i}: ${row.width} × ${row.height}</text></svg>`), left, top });
  }
  await sharp({ create: { width: 1280, height: Math.ceil(batch.length / 4) * 288, channels: 4, background: '#414954' } }).composite(layers).png().toFile(resolve(out, `unregistered-${page}.png`));
}
console.log(`${rows.length} source files; ${candidates.length} without cutout use (some are terrain atlases). Review: ${out}`);
