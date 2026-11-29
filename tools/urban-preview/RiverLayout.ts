export const size = 19;
export const river = { start: 8.25, end: 10.75 };
export const crossings = [7, 13] as const;
export const roadRows = [1, 7, 12, 17];
export const roadHalfWidth = 0.38;
export const quayOpeningHalfWidth = 0.46;

export function isPromenade(v: number): boolean {
  return (v >= 7 + roadHalfWidth && v < river.start)
    || (v >= river.end && v <= 12 - roadHalfWidth);
}

export function isQuayOpening(u: number): boolean {
  return crossings.some(center => Math.abs(u - center) <= quayOpeningHalfWidth);
}

export function isWater(u: number, v: number): boolean {
  return u >= 0 && u < size && v >= river.start && v < river.end;
}

export function isCrossing(u: number): boolean {
  return crossings.some(center => Math.abs(u - center) <= roadHalfWidth);
}

export function isRoad(u: number, v: number): boolean {
  return isCrossing(u) || roadRows.some(center => Math.abs(v - center) <= roadHalfWidth)
    || (Math.abs(u - 1) <= roadHalfWidth && ((v >= 1 && v <= 7) || (v >= 12 && v <= 17)));
}

export function isWalkable(u: number, v: number): boolean {
  return u >= 0 && u < size && v >= 0 && v < size && (!isWater(u, v) || isCrossing(u));
}

export type Placement = { asset: string; u: number; v: number };
export const buildings: Placement[] = [
  { asset: 'soviet-grey-balcony-apartments', u: 3, v: 3 },
  { asset: 'city-brick-shop-apartments', u: 5.2, v: 3 },
  { asset: 'soviet-apartment-block', u: 3, v: 5.2 },
  { asset: 'soviet-district-bank', u: 5.2, v: 5.2 },
  { asset: 'soviet-brick-balcony-apartments', u: 9, v: 3 },
  { asset: 'soviet-weathered-apartments', u: 11.2, v: 3 },
  { asset: 'soviet-apartment-block', u: 9, v: 5.2 },
  { asset: 'soviet-village-shop', u: 11.2, v: 5.2 },
  { asset: 'soviet-small-factory', u: 3.7, v: 13.6 },
  { asset: 'soviet-rusted-warehouse', u: 5.6, v: 13.6 },
  { asset: 'soviet-oil-pumpjack', u: 2, v: 14.4 },
  { asset: 'soviet-compact-refinery', u: 4.7, v: 15.4 },
  { asset: 'soviet-weathered-apartments', u: 9, v: 13.7 },
  { asset: 'soviet-apartment-block', u: 11.2, v: 13.7 },
  { asset: 'soviet-brick-workshop', u: 9, v: 15.6 },
  { asset: 'city-brick-shop-apartments', u: 11.2, v: 15.6 },
  { asset: 'soviet-village-shop', u: 15, v: 4 },
  { asset: 'village-timber-house', u: 17, v: 5.3 },
  { asset: 'village-barn', u: 17.2, v: 3.5 },
  { asset: 'village-cottage-porch', u: 15, v: 14 },
  { asset: 'wooden-utility-hall', u: 17.1, v: 13.6 },
  { asset: 'snow-log-house', u: 17, v: 15.5 },
];
