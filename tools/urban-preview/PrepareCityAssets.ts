import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { withSpriteMetadata } from './SpriteMetadata.js';
const source = new URL('../../art-source/urban-warfare/road-core/snow-from-sand.png', import.meta.url);
const target = new URL('../../mods/ca/bits/terrain/rubberduck/urban_snow_base.png', import.meta.url);
await writeFile(target, withSpriteMetadata(await readFile(source), { FrameSize: '128,64', FrameAmount: '16' }));
console.log('Prepared native snow atlas: original image data retained; frame metadata added.');
// The general water marker bleeds beyond its logical tile. Those pixels leak
// around a curved urban river even when the ground raster covers its own diamond.
// Make an Urban-only binary-mask derivative; never change the shared marker.
const waterSource = new URL('../../mods/ca/bits/terrain/rubberduck/water_marker_v01.png', import.meta.url);
const water = await sharp(await readFile(waterSource)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
assert.deepEqual([water.info.width, water.info.height], [128, 64]);
for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++)
  if (Math.abs((x + .5 - 64) / 64) + Math.abs((y + .5 - 32) / 32) >= 1)
    water.data[(y * 128 + x) * 4 + 3] = 0;
await writeFile(new URL('../../mods/ca/bits/terrain/rubberduck/urban_water_base.png', import.meta.url),
  await sharp(water.data, { raw: { width: 128, height: 64, channels: 4 } }).png().toBuffer());
console.log('Prepared Urban-only water footprint: original colors retained, overhanging alpha removed.');
