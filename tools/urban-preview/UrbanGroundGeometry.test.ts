import assert from 'node:assert/strict';
import test from 'node:test';
import { bridgeAbutmentAt, diamondSample, groundLayerDepth, winterSnowAt } from './UrbanGroundGeometry.js';
import { generateCity, urbanAt, waterAt, cityPoint, type CityAsset } from './CityGenerator.js';
import { readFileSync } from 'node:fs';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));

test('ground diamond donors use only integer translations, including negative world coordinates', () => {
  for (const [width, height] of [[64, 32], [80, 40]]) {
    for (let gx = -160; gx <= 160; gx++) for (let gy = -80; gy <= 80; gy++) {
      const [x, y] = diamondSample(gx, gy, width, height);
      assert(Number.isInteger(x) && Number.isInteger(y));
      assert(x >= 0 && x < width && y >= 0 && y < height);
      assert(Math.abs((x - width / 2) / (width / 2)) + Math.abs((y - height / 2) / (height / 2)) <= 1);
      assert.deepEqual(diamondSample(gx + width / 2, gy + height / 2, width, height), [x, y]);
    }
  }
});

test('both planned quays and every bridge head are urban, including gaps between building blocks', () => {
  for (const seed of [1, 7, 42]) {
    const plan = generateCity(seed, 12, catalog);
    for (let u = plan.riverReach[0]; u <= plan.riverReach[1]; u++)
      for (const side of [-1, 1]) assert(urbanAt(plan, u, plan.river + side * 2));
    for (const crossing of plan.crossings) for (const side of [-1, 1]) {
      assert(urbanAt(plan, crossing, plan.river + side * 2));
      assert(waterAt(plan, crossing, plan.river + side), 'Bridge still stands over real water');
      const point = cityPoint(plan, crossing, plan.river + side * 1.4);
      const logical = plan.reflected ? [point[1], point[0]] : point;
      assert(bridgeAbutmentAt(plan.river, crossing, logical[0], logical[1]));
    }
  }
});

test('large ground chunks sort below every actor row, not across quay wall faces', () => {
  for (let players = 2; players <= 16; players++) {
    const size = 56 + Math.max(0, Math.ceil((players - 4) / 2)) * 8;
    const width = size + 8, height = size * 2 + 16;
    // Isometric world depth is 724 units per staggered row. Include a full
    // extra chunk and wall-face extent, rather than testing only its center.
    assert((height + 16) * 724 + groundLayerDepth(width, height) < -4096);
  }
});

test('abutments support only the existing one-wide crossing ends, not open water beside it', () => {
  assert(bridgeAbutmentAt(40, 20, 20.49, 41.3));
  assert(bridgeAbutmentAt(40, 20, 19.51, 38.7));
  assert(!bridgeAbutmentAt(40, 20, 20.5, 41.3));
  assert(!bridgeAbutmentAt(40, 20, 20, 41));
  assert(!bridgeAbutmentAt(40, 20, 20, 42.5));
});

test('winter masks are deterministic connected-scale patches, with an explicit cleared-surface opt-out', () => {
  let snowy = 0, bare = 0, neighbors = 0;
  for (let x = -64; x < 64; x++) for (let y = -64; y < 64; y++) {
    const u = x / 8, v = y / 8;
    assert(!winterSnowAt(42, u, v, 1), 'Cleared traffic surfaces must not get snow');
    const here = winterSnowAt(42, u, v, .6);
    assert.equal(here, winterSnowAt(42, u, v, .6));
    if (here) {
      snowy++;
      if (winterSnowAt(42, u + 1 / 64, v, .6)) neighbors++;
    } else bare++;
  }
  assert(snowy > 500 && bare > snowy, 'Patchy thaw winter, not a white carpet');
  assert(neighbors > snowy * .9, 'Snow must form patches, not isolated pixel noise');
});
