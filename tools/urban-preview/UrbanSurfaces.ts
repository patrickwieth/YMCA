import { isPromenade, isQuayOpening, isRoad, isWater, roadHalfWidth, roadRows, size } from './RiverLayout.js';

export type Surface = 'outside' | 'water' | 'road' | 'paving' | 'yard' | 'dirt' | 'snow';
export const sidewalkWidth = 0.24;
export const blocks = [
  { u0: 1.65, u1: 6.35, v0: 1.65, v1: 6.35, kind: 'yard' },
  { u0: 7.65, u1: 12.35, v0: 1.65, v1: 6.35, kind: 'yard' },
  { u0: 1.65, u1: 6.35, v0: 12.65, v1: 16.35, kind: 'yard' },
  { u0: 7.65, u1: 12.35, v0: 12.65, v1: 16.35, kind: 'yard' },
] as const;

export function surfaceAt(u: number, v: number): Surface {
  if (u < 0 || v < 0 || u >= size || v >= size) return 'outside';
  // Water has priority even under a bridge. The actual source bridge is a sprite;
  // never paint an asphalt land causeway into the river to hide approach gaps.
  if (isWater(u, v)) return 'water';
  if (isRoad(u, v)) return 'road';
  if (isPromenade(v)) return 'paving';
  if (u <= 13.7 && (roadRows.some(row => Math.abs(v - row) <= roadHalfWidth + sidewalkWidth)
    || [1, 7, 13].some(column => Math.abs(u - column) <= roadHalfWidth + sidewalkWidth))) return 'paving';
  // Small bank forecourt and pedestrian passages through otherwise paved yards.
  if (u >= 4.2 && u <= 6.35 && v >= 5.65 && v <= 6.65) return 'paving';
  for (const block of blocks) {
    if (u >= block.u0 && u <= block.u1 && v >= block.v0 && v <= block.v1) return block.kind;
  }
  // Local village approaches stay on their own bank; no fringe cross-river route.
  if (u >= 13.6 && u <= 17.8 && (Math.abs(v - 5.8) <= 0.16 || Math.abs(v - 15.8) <= 0.16)) return 'dirt';
  if (u >= 14.1 && u <= 15.9 && ((v >= 3.1 && v <= 4.9) || (v >= 13.3 && v <= 14.8))) return 'dirt';
  return 'snow';
}

export const screenOrigin = { x: 1280, y: 64 };
export function project(u: number, v: number): [number, number] {
  return [Math.round(screenOrigin.x + (u - v) * 64), Math.round(screenOrigin.y + (u + v) * 32)];
}
export function unproject(x: number, y: number): [number, number] {
  return [((x - screenOrigin.x) / 64 + (y - screenOrigin.y) / 32) / 2,
    ((y - screenOrigin.y) / 32 - (x - screenOrigin.x) / 64) / 2];
}

export type SurfaceClip = 'road' | 'paving';
export interface StampMask { quayEdge?: number; clip?: SurfaceClip }
export function keepStampPixel(x: number, y: number, options: StampMask): boolean {
  const [u, v] = unproject(x + 0.5, y + 0.5);
  if (options.quayEdge !== undefined) {
    const along = (x + 0.5 - screenOrigin.x) / 64 + options.quayEdge;
    if (along < 0 || along >= size || isQuayOpening(along)) return false;
  }
  return !options.clip || surfaceAt(u, v) === options.clip;
}

export function pavingPixel(x: number, y: number, u: number, v: number): [number, number] {
  // Translation only of a source parallelogram: no interpolation, recoloring,
  // synthesised slab lines, rotation or non-native pixel density.
  return [x - screenOrigin.x - Math.floor(u) * 64 + Math.floor(v * 2) * 32 + 97,
    y - screenOrigin.y - Math.floor(u) * 32 - Math.floor(v * 2) * 16 + 39];
}
