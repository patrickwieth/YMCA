import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { withSpriteMetadata } from './SpriteMetadata.js';
const source = new URL('../../art-source/urban-warfare/road-core/snow-from-sand.png', import.meta.url);
const target = new URL('../../mods/ca/bits/terrain/rubberduck/urban_snow_base.png', import.meta.url);
await writeFile(target, withSpriteMetadata(await readFile(source), { FrameSize: '128,64', FrameAmount: '16' }));
console.log('Prepared native snow atlas: original image data retained; frame metadata added.');
// Logical water remains Water terrain, but its base image must not reveal blue
// diamond outlines when the terrain and actor rasters round differently at low
// zoom. The continuous ground layer draws the actual river, including its shore.
// Back that layer with the same native snow as its surroundings, not a second,
// independently sampled water silhouette. Shared water markers are untouched.
const backing = await sharp(await readFile(source)).extract({left:0,top:0,width:128,height:64}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([backing.info.width,backing.info.height],[128,64]);
await writeFile(new URL('../../mods/ca/bits/terrain/rubberduck/urban_water_base.png', import.meta.url),
  await sharp(backing.data,{raw:{width:128,height:64,channels:4}}).png().toBuffer());
console.log('Prepared snow-backed logical water; the generated river layer supplies visible water.');
