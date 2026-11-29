import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildings, crossings, isRoad, isWater, river, size } from './RiverLayout.js';
import { industrialFootprints, pumpjackGroundPolygon } from './UrbanFootprints.js';
import { props, roadDetails } from './UrbanDetails.js';
import { blocks, keepStampPixel, pavingPixel, project, surfaceAt, unproject } from './UrbanSurfaces.js';

test('pumpjack foundation no longer overhangs the road and fits its native footprint', () => {
  const placement = buildings.find(building => building.asset === 'soviet-oil-pumpjack')!;
  const footprint = industrialFootprints[placement.asset];
  const polygon = pumpjackGroundPolygon(placement);
  for (let edge = 0; edge < polygon.length; edge++) {
    const a = polygon[edge], b = polygon[(edge + 1) % polygon.length];
    for (let step = 0; step <= 32; step++) {
      const u = a[0] + (b[0] - a[0]) * step / 32;
      const v = a[1] + (b[1] - a[1]) * step / 32;
      assert(!isRoad(u, v));
      assert(!isWater(u, v));
      assert(u >= footprint.u - 0.5 && u <= footprint.u + footprint.width - 0.5);
      assert(v >= footprint.v - 0.5 && v <= footprint.v + footprint.height - 0.5);
    }
  }
  // Guard the observed regression, not only the newly selected coordinates.
  assert(pumpjackGroundPolygon({ u: 3, v: 15.6 }).some(([u, v]) => isRoad(u, v)));
});

test('industrial occupied cells neither overlap each other nor block public roads', () => {
  const occupied = new Set<string>();
  for (const footprint of Object.values(industrialFootprints)) {
    for (let u = footprint.u; u < footprint.u + footprint.width; u++) {
      for (let v = footprint.v; v < footprint.v + footprint.height; v++) {
        const key = `${u},${v}`;
        assert(!occupied.has(key), key);
        assert(!isRoad(u, v), key);
        assert(!isWater(u, v), key);
        occupied.add(key);
      }
    }
  }
  for (const prop of props.filter(prop => ['city-van-se', 'delivery-truck-se'].includes(prop.asset))) {
    assert(!occupied.has(`${Math.round(prop.u)},${Math.round(prop.v)}`), prop.asset);
  }
});

test('canal remains source water under every crossing and district mask', () => {
  for (let u = 0.125; u < size; u += 0.125) {
    for (let v = river.start; v < river.end; v += 0.125) {
      assert.equal(surfaceAt(u, v), 'water');
      const [x, y] = project(u, v + 0.02);
      assert(!keepStampPixel(x, y, { clip: 'road' }));
      assert(!keepStampPixel(x, y, { clip: 'paving' }));
    }
  }
});

test('all courtyard masks are on land and do not replace public road surfaces', () => {
  for (const block of blocks) {
    for (let u = block.u0; u <= block.u1; u += 0.125) {
      for (let v = block.v0; v <= block.v1; v += 0.125) {
        assert(!isWater(u, v));
        assert(['yard', 'paving'].includes(surfaceAt(u, v)));
      }
    }
  }
  for (const crossing of crossings) assert.equal(surfaceAt(crossing, 5), 'road');
});

test('street furniture and parked cars do not occupy the canal or roadway', () => {
  for (const prop of props) {
    assert(!['outside', 'road', 'water'].includes(surfaceAt(prop.u, prop.v)), prop.asset);
  }
});

test('road marks cannot expand road coverage', () => {
  assert(roadDetails.length > 100);
  for (const mark of roadDetails) {
    const [x, y] = project(mark.u, mark.v);
    for (let dy = -8; dy <= 8; dy++) {
      for (let dx = -8; dx <= 8; dx++) {
        const [u, v] = unproject(x + dx + 0.5, y + dy + 0.5);
        assert.equal(keepStampPixel(x + dx, y + dy, { clip: mark.clip }), surfaceAt(u, v) === 'road');
      }
    }
  }
});

test('paving repeats by translation at native scale and stays inside donor image', () => {
  for (let u = 0.1; u < 10; u += 0.17) {
    for (let v = 0.1; v < 10; v += 0.19) {
      const [x, y] = project(u, v);
      const [pu, pv] = unproject(x + 0.5, y + 0.5);
      const original = pavingPixel(x, y, pu, pv);
      assert(original.every(Number.isInteger));
      assert(original[0] >= 64 && original[0] <= 161);
      assert(original[1] >= 38 && original[1] <= 87);
      assert.deepEqual(pavingPixel(x + 64, y + 32, pu + 1, pv), original);
      assert.deepEqual(pavingPixel(x - 32, y + 16, pu, pv + 0.5), original);
    }
  }
});

test('precise quay openings preserve neighboring walls, independently of face depth', () => {
  for (const crossing of crossings) {
    const [x, y] = project(crossing, river.start);
    for (const depth of [0, 8, 20]) {
      assert(!keepStampPixel(x, y + depth, { quayEdge: river.start }));
      assert(keepStampPixel(x + 40, y + depth, { quayEdge: river.start }));
      assert(keepStampPixel(x - 40, y + depth, { quayEdge: river.start }));
    }
  }
});
