import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { unzipSync } from 'fflate';
import { diamondSample } from './UrbanGroundGeometry.js';

const sample = (x: number, y: number) => diamondSample(x + .5, y + .5, 768, 384).map(v => v - .5);
test('water samples the complete native rhombus without transparent fringe or small-tile repetition', async () => {
  const source = await sharp(await readFile(new URL('../../mods/ca/bits/terrain/rubberduck/water_v01.png', import.meta.url))).ensureAlpha().raw().toBuffer();
  const visited = new Set<number>();
  let different = 0;
  for (let y = -192; y < 192; y++) for (let x = -384; x < 384; x++) {
    const [sx, sy] = sample(x, y), i = (sy * 768 + sx) * 4;
    assert(Number.isInteger(sx) && Number.isInteger(sy));
    assert(sx >= 0 && sx < 768 && sy >= 0 && sy < 384);
    assert(source[i + 3] >= 212, 'Only the geometric interior, never the transparent exterior');
    visited.add(i);
    const [tx, ty] = sample(x + 128, y), j = (ty * 768 + tx) * 4;
    if (!source.subarray(i, i + 3).equals(source.subarray(j, j + 3))) different++;
    assert.deepEqual(sample(x + 384, y + 192), [sx, sy]);
    assert.deepEqual(sample(x - 384, y + 192), [sx, sy]);
  }
  assert.equal(visited.size, 768 * 384 / 2);
  assert(different > 768 * 384 * .8, 'Do not repeat a 128px water fragment');
  // Every interior source pixel is retained in place within one contiguous patch.
  for (let y = 0; y < 384; y++) for (let x = 0; x < 768; x++)
    if (Math.abs(x + .5 - 384) / 384 + Math.abs(y + .5 - 192) / 192 <= 1)
      assert.deepEqual(sample(x - 384, y), [x, y]);
});
test('native runtime embeds the full water donor at original pixel density', async () => {
  const root = new URL('../../', import.meta.url);
  const kit = unzipSync(await readFile(new URL('OpenRA.Mods.CA/MapGeneration/UrbanRuntime/kit.zip', root)));
  const pixels = await sharp(await readFile(new URL('mods/ca/bits/terrain/rubberduck/water_v01.png', root))).ensureAlpha().raw().toBuffer();
  assert.deepEqual(Buffer.from(kit['samples/water.rgba']), pixels);
});
