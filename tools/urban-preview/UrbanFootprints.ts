import type { Placement } from './RiverLayout.js';

export interface NativeFootprint {
  u: number;
  v: number;
  width: number;
  height: number;
}

// The long pumpjack base is not a generic 2x2 building. Reserve its full length
// and pack the neighboring industrial buildings into separate native cells.
// These are explicit development collision bounds, not inferred from roof pixels.
export const industrialFootprints: Record<string, NativeFootprint> = {
  'soviet-oil-pumpjack': { u: 2, v: 13, width: 1, height: 4 },
  'soviet-small-factory': { u: 3, v: 13, width: 2, height: 2 },
  'soviet-rusted-warehouse': { u: 5, v: 13, width: 2, height: 2 },
  'soviet-compact-refinery': { u: 4, v: 15, width: 2, height: 2 },
};

// Source-space corners of the pumpjack's visible foundation (not its elevated
// beam). Relative to the pinned batch07 source anchor [130,172], at native scale.
export const pumpjackFoundation = [[28, 195], [192, 113], [235, 143], [73, 225]] as const;
export function pumpjackGroundPolygon(placement: Pick<Placement, 'u' | 'v'>): [number, number][] {
  return pumpjackFoundation.map(([x, y]) => {
    const dx = x - 130, dy = y - 172;
    return [placement.u + (dx / 64 + dy / 32) / 2, placement.v + (dy / 32 - dx / 64) / 2];
  });
}
