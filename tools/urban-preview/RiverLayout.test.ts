import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildings, crossings, isCrossing, isPromenade, isQuayOpening, isWalkable, isWater, quayOpeningHalfWidth, river, roadHalfWidth, size } from './RiverLayout.js';

// Layout-only connectivity at quarter-cell resolution. This deliberately makes
// no claim about OpenRA movement, bridge actors or final building footprints.
function canCross(enabled: readonly number[]): boolean {
  const resolution = 4;
  const count = size * resolution;
  const queue: [number, number][] = [[2, 2]];
  const seen = new Set<string>();
  for (let index = 0; index < queue.length; index++) {
    const [x, y] = queue[index];
    const key = `${x},${y}`;
    if (seen.has(key) || x < 0 || y < 0 || x >= count || y >= count) continue;
    seen.add(key);
    const u = (x + 0.5) / resolution;
    const v = (y + 0.5) / resolution;
    if (isWater(u, v) && !enabled.some(center => Math.abs(u - center) <= roadHalfWidth)) continue;
    if (v > river.end) return true;
    queue.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
  }
  return false;
}

test('river reaches both boundaries without an edge crossing', () => {
  for (const u of [0, 0.125, size - 0.125]) {
    assert(isWater(u, (river.start + river.end) / 2));
    assert(!isCrossing(u));
    assert(!isWalkable(u, (river.start + river.end) / 2));
  }
  assert(!isWalkable(-1, 9));
  assert(!isWalkable(size, 9));
  assert(!canCross([]));
});

test('each inner-city bridge connects the two banks independently', () => {
  assert.equal(crossings.length, 2);
  for (const bridge of crossings) assert(canCross([bridge]));
});

test('promenades stay on land and connect to both bank-side streets', () => {
  assert(isPromenade(7 + roadHalfWidth));
  assert(isPromenade(12 - roadHalfWidth));
  for (let v = 0; v < size; v += 0.03125) {
    if (isPromenade(v)) assert(!isWater(3, v));
  }
});

test('quay openings cover roads without deleting neighboring wall modules', () => {
  for (const center of crossings) {
    assert(isQuayOpening(center - roadHalfWidth));
    assert(isQuayOpening(center + roadHalfWidth));
    assert(!isQuayOpening(center - quayOpeningHalfWidth - 0.01));
    assert(!isQuayOpening(center + quayOpeningHalfWidth + 0.01));
  }
});

test('building anchors stay on land, clear of crossing axes', () => {
  for (const building of buildings) {
    assert(isWalkable(building.u, building.v), building.asset);
    assert(!isWater(building.u, building.v), building.asset);
    assert(!isCrossing(building.u), building.asset);
  }
});
