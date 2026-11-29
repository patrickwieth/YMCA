import { crossings, roadRows, size, type Placement } from './RiverLayout.js';

export type Detail = Placement & { clip: 'road' };
export const roadDetails: Detail[] = [];
for (const v of roadRows) {
  for (let index = 1; index < size * 2; index++) {
    const u = index / 2;
    if (![1, ...crossings].some(column => Math.abs(u - column) < 0.7)) {
      roadDetails.push({ asset: 'street-yellow-dash-fall', u, v, clip: 'road' });
    }
    if (index % 2 === 0) roadDetails.push({
      asset: index % 4 === 0 ? 'bridge-asphalt-crack-a' : 'bridge-asphalt-crack-b',
      u: u + 0.19, v: v + (index % 4 === 0 ? 0.23 : -0.19), clip: 'road',
    });
  }
}
for (const u of [1, ...crossings]) {
  for (let index = 1; index < size * 2; index++) {
    const v = index / 2;
    if (!roadRows.some(row => Math.abs(v - row) < 0.7)) {
      roadDetails.push({ asset: 'street-yellow-dash-rise', u, v, clip: 'road' });
    }
    if (index % 2 === 0) roadDetails.push({
      asset: index % 4 === 0 ? 'bridge-asphalt-crack-b' : 'bridge-asphalt-crack-a',
      u: u + (index % 4 === 0 ? -0.2 : 0.18), v: v + 0.16, clip: 'road',
    });
  }
}
for (const [u, v, axis] of [[6.15, 7, 'u'], [7, 6.15, 'v'], [12.15, 12, 'u'], [13, 12.85, 'v']] as const) {
  for (let bar = 0; bar < 4; bar++) {
    for (const part of [-1, 0, 1]) roadDetails.push({
      asset: axis === 'u' ? 'crosswalk-stripe-rise-east' : 'crosswalk-stripe-fall-east',
      u: u + (axis === 'u' ? bar * 0.12 : part * 0.18),
      v: v + (axis === 'v' ? bar * 0.12 : part * 0.18), clip: 'road',
    });
  }
}

export const props: Placement[] = [
  { asset: 'urban-bench', u: 4.8, v: 6.15 },
  { asset: 'urban-bench', u: 5.7, v: 6.15 },
  { asset: 'city-minibus-se', u: 3.7, v: 6.1 },
  { asset: 'city-compact-se', u: 9.8, v: 6.1 },
  { asset: 'parked-red-sedan', u: 6.05, v: 3.1 },
  { asset: 'parked-red-sedan', u: 12.05, v: 4 },
  { asset: 'city-van-se', u: 6.1, v: 15.65 },
  { asset: 'delivery-truck-se', u: 3.1, v: 15.5 },
  { asset: 'city-compact-se', u: 12.1, v: 15.5 },
  { asset: 'city-van-se', u: 14.6, v: 5.9 },
  { asset: 'parked-red-sedan', u: 14.1, v: 15.5 },
  { asset: 'wooden-yard-barrel', u: 3.15, v: 14.9 },
  { asset: 'wooden-yard-barrel', u: 3.35, v: 14.95 },
  { asset: 'wooden-yard-barrel', u: 15.7, v: 5.5 },
  { asset: 'wooden-yard-barrel', u: 16.2, v: 15.2 },
  { asset: 'loaded-village-cart', u: 16, v: 15.8 },
  { asset: 'empty-handcart', u: 15.6, v: 4.7 },
  { asset: 'roofed-stone-well', u: 16, v: 14.7 },
  { asset: 'small-well', u: 16.3, v: 5.8 },
  { asset: 'urban-streetlamp', u: 1.55, v: 6.45 },
  { asset: 'urban-streetlamp', u: 6.45, v: 6.45 },
  { asset: 'urban-streetlamp', u: 7.55, v: 1.55 },
  { asset: 'urban-streetlamp', u: 12.45, v: 6.45 },
  { asset: 'urban-streetlamp', u: 6.45, v: 12.55 },
  { asset: 'urban-streetlamp', u: 12.45, v: 16.45 },
];
for (const u of [2.5, 5, 8.5, 11, 14.5, 17]) {
  props.push({ asset: 'urban-streetlamp', u, v: 8.02 });
  props.push({ asset: 'urban-streetlamp', u: u + 0.3, v: 11.03 });
}
for (const u of [3.7, 9.7, 15.7]) {
  props.push({ asset: 'urban-bench', u, v: 7.87 });
  props.push({ asset: 'urban-bench', u: u + 0.7, v: 11.2 });
}
