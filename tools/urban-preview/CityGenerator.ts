import { collapseWave, type WaveEdge } from './NeighborhoodWave.js';

export const residentialIncomeAssets = ['urban-konsum', 'urban-supermarket', 'urban-weekly-market', 'urban-market-hall'];

export interface CityAsset {
  id: string; category: string; size: [number, number];
  serviceVehicleRole?: 'fire' | 'police';
  runtimeExclusionReason?: string;
  civicRole?: 'fire' | 'police';
  frontage?: 'u' | 'v';
  site_size?: [number, number];
  footprint_size?: [number, number];
  industrialOnly?: boolean;
  ruralOnly?: boolean;
  maxPerMap?: number;
  ground_in_cutout?: [number, number];
  road_ground_bounds?: [number,number,number,number];
  foundation?: { corners: [number, number][]; coordinates: 'cutout-pixels'; review: string };
}
export type District = 'residential' | 'industrial' | 'village';
export interface CityObject {
  asset: string; u: number; v: number; width: number; height: number;
  mirrored: boolean; district: District; entrance?: [number, number]; waterDecoration?: boolean;
  access?: [number, number];
  civicRole?: 'fire' | 'police';
}
export interface CityServiceSite {
  role: 'fire' | 'police'; objectIndex: number;
  driveway: [number, number][]; roadConnection: [number, number][];
  parking?: [number, number][]; vehicleObjectIndices?: number[];
}
export interface CityBlock {
  left: number; right: number; top: number; bottom: number; district: District;
  form: 'perimeter' | 'quay-court' | 'civic-square' | 'village-lanes' | 'open-land' | 'industrial-yard';
}
export interface CitySubBlock {
  blockIndex: number; use: 'housing' | 'park' | 'civic' | 'industry';
  left: number; right: number; top: number; bottom: number;
}
export type PublicSpaceRole = 'garden' | 'play' | 'square';
// A stable purpose controls paths AND furniture, not just a decorative label.
export function publicSpaceRole(plan: CityPlan, zone: CitySubBlock): PublicSpaceRole {
  if (zone.use === 'civic') return 'square';
  if ((zone.right-zone.left)*(zone.bottom-zone.top) < 12) return 'garden';
  const choice = (Math.imul(plan.seed ^ zone.blockIndex, 0x45d9f3b) + zone.left*17 + zone.top*31) >>> 0;
  if (plan.subBlocks.some(z => z.blockIndex === zone.blockIndex && z.use === 'civic') && choice % 2 === 0) return 'square';
  return (['garden', 'play', 'square'] as const)[choice % 3];
}
export interface CityParcel {
  u: number; v: number; width: number; height: number;
  mirrored: boolean; street: string; blockIndex: number;
}
export interface CityStreet {
  axis: 'u' | 'v'; fixed: number; start: number; end: number;
  tier: 'arterial' | 'local' | 'approach';
}
export interface CityTree { u: number; v: number; variant: number }
export interface CityPlan {
  version: 1; seed: number; players: number; size: number; river: number;
  reflected: boolean;
  columns: number[]; rows: number[]; crossings: number[];
  streets: CityStreet[];
  trees: CityTree[];
  gardens: [number, number, number, number][];
  starts: [number, number][]; resources: [number, number][]; objects: CityObject[];
  industrialCenters: [number, number][];
  blocks: CityBlock[];
  parcels: CityParcel[];
  subBlocks: CitySubBlock[];
  riverReach: [number, number];
  civicAprons: [number, number, number, number][];
  walkways: [number, number][];
  services: CityServiceSite[];
  missingServiceArt: ('fire' | 'police')[];
  ruralCompounds?: { blockIndex: number; court: [number, number]; members: number[]; approach: [number, number] }[];
  residentialCourts?: { blockIndex:number; zone:[number,number,number,number]; kind:'seating'|'play'|'garden'; anchor:[number,number]; members:number[] }[];
  ruralDirtPatches?: number[][];
  ruralTracks?: number[][];
  neighborhoodWave?: { decisions: number; backtracks: number; propagations: number; connections: number; blocks: { blockIndex: number; compact: boolean; choice: number }[] };
}
export const RETIRED_RURAL_FRONTAGES: readonly string[] = ['city-shop-block','soviet-village-shop',
  'wooden-utility-hall','village-brick-courtyard-house','village-brick-row-houses',
  'village-winter-corner-shop','village-wooden-barracks','village-snow-stone-timber-pair',
  'village-dark-timber-gable','village-timber-house'];
export const RURAL_HOMES: readonly string[] = ['snow-log-house','village-cottage-porch',
  'village-winter-timber-cottage','village-log-house-shed','village-straw-cottage','village-farmhouse-winter'];
export const key = (u: number, v: number) => `${u},${v}`;
/** Canonical planning axes <-> physical map axes. Reflection is its own inverse.
 * Keep a single planner; exporters transform terrain, actors and art together. */
export function cityPoint(plan: CityPlan, u: number, v: number): [number, number] {
  return plan.reflected ? [v, u] : [u, v];
}
export function randomSource(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/** Occupied cells enclose reviewed wall bases at the catalog ground anchor.
 * Roof bounds are unsuitable: height and roof overhang are not ground collision. */
export function buildingFootprint(asset: CityAsset, mirrored: boolean): [number, number] {
  let width = asset.footprint_size?.[0] ?? (asset.size[0] >= 150 ? 2 : 1), height = asset.footprint_size?.[1] ?? width;
  if (asset.id === 'soviet-oil-pumpjack') { width = 1; height = 4; }
  if (asset.foundation) {
    if (!asset.ground_in_cutout || asset.foundation.corners.length < 3) throw new Error(`Incomplete foundation calibration: ${asset.id}`);
    const [gx, gy] = asset.ground_in_cutout;
    const projected = asset.foundation.corners.map(([x, y]) => [(x - gx) / 128 + (y - gy) / 64, -(x - gx) / 128 + (y - gy) / 64]);
    width = Math.max(1, Math.ceil(2 * Math.max(...projected.map(p => Math.abs(p[0])))));
    height = Math.max(1, Math.ceil(2 * Math.max(...projected.map(p => Math.abs(p[1])))));
  }
  return mirrored ? [height, width] : [width, height];
}
const measureBuildingFootprint = buildingFootprint;
/** Source support envelope at the engine's actual footprint centre. Roof height
 * is not a ground footprint; steps/plinths and lower wall bases are included. */
export function buildingRoadBounds(asset:CityAsset,o:CityObject):[number,number,number,number] {
  const b=asset.road_ground_bounds;
  if(!b) throw new Error(`Missing street-clearance calibration: ${asset.id}`);
  const u=o.u+(o.width-1)/2,v=o.v+(o.height-1)/2;
  return o.mirrored ? [u+b[1],v+b[0],u+b[3],v+b[2]] : [u+b[0],v+b[1],u+b[2],v+b[3]];
}
function supportHitsStreet(b:readonly number[],s:CityStreet):boolean {
  // Driving surface, not the .62 sidewalk band. A one-pixel safety margin
  // avoids source support pixels sharing asphalt at a rounding boundary.
  const half=(s.tier==='arterial'?.42:s.tier==='approach'?.36:.29)+.02;
  const crossMin=s.axis==='u'?b[1]:b[0],crossMax=s.axis==='u'?b[3]:b[2];
  const alongMin=s.axis==='u'?b[0]:b[1],alongMax=s.axis==='u'?b[2]:b[3];
  return crossMin<s.fixed+half && crossMax>s.fixed-half && alongMin<s.end+.5 && alongMax>s.start-.5;
}
export function buildingOverlapsCarriageway(plan:CityPlan,asset:CityAsset,o:CityObject):boolean {
  const bounds=buildingRoadBounds(asset,o);
  return plan.streets.some(s=>supportHitsStreet(bounds,s));
}
export function cells(o: CityObject): [number, number][] {
  return Array.from({ length: o.width * o.height }, (_, i) => [o.u + i % o.width, o.v + Math.floor(i / o.width)]);
}
export function urbanRiverReach(plan: CityPlan): [number, number] { return plan.riverReach; }
export function urbanAt(plan: CityPlan, u: number, v: number): boolean {
  // The quay strip is outside the building blocks, but is still city ground.
  // Otherwise every bridge approach is incorrectly rendered as a rural dirt patch.
  return (u >= plan.riverReach[0] && u <= plan.riverReach[1] && Math.abs(v - plan.river) <= 3) ||
    plan.blocks.some(b => b.district !== 'village' && u >= b.left - 1 && u <= b.right && v >= b.top - 1 && v <= b.bottom);
}
export function riverCenterAt(plan: CityPlan, u: number): number {
  const [left, right] = urbanRiverReach(plan);
  const distance = u < left ? left - u : u > right ? u - right : 0;
  const t = Math.min(distance / 10, 1);
  const envelope = t * t * (3 - 2 * t);
  const phase = ((plan.seed >>> (u < left ? 0 : 8)) & 255) / 255 * Math.PI * 2;
  return plan.river + 5 * envelope * Math.sin(distance / 7 + phase);
}
export function waterAt(plan: CityPlan, u: number, v: number): boolean { return Math.abs(v - riverCenterAt(plan, u)) < 1.5; }
export function roadAt(plan: CityPlan, u: number, v: number): boolean {
  return waterAt(plan, u, v) ? plan.crossings.includes(u) :
    plan.streets.some(s => s.axis === 'u' ? v === s.fixed && u >= s.start && u <= s.end :
      u === s.fixed && v >= s.start && v <= s.end);
}
function cachedUrbanLookup(plan: CityPlan) {
  const size=plan.size, mask=new Uint8Array(size*size);
  const fill=(l:number,t:number,r:number,b:number)=>{
    for(let u=Math.max(0,Math.ceil(l));u<=Math.min(size-1,Math.floor(r));u++)
      for(let v=Math.max(0,Math.ceil(t));v<=Math.min(size-1,Math.floor(b));v++) mask[u*size+v]=1;
  };
  fill(plan.riverReach[0],plan.river-3,plan.riverReach[1],plan.river+3);
  for(const b of plan.blocks) if(b.district!=='village') fill(b.left-1,b.top-1,b.right,b.bottom);
  return (_plan:CityPlan,u:number,v:number):boolean=>
    u>=0 && v>=0 && u<size && v<size && !(u%1) && !(v%1) ? mask[u*size+v]!==0 : urbanAt(plan,u,v);
}
function cachedRiverLookup(plan: CityPlan) {
  const known=new Map<number,number>();
  return (_plan:CityPlan,u:number):number=>{
    const previous=known.get(u);
    if(previous!==undefined) return previous;
    const value=riverCenterAt(plan,u);known.set(u,value);return value;
  };
}
function cachedRoadLookup(plan: CityPlan) {
  const size=plan.size, mask=new Uint8Array(size*size), centers:number[]=[];
  for(let u=0;u<size;u++) centers.push(riverCenterAt(plan,u));
  for(const s of plan.streets) {
    if(s.fixed<0 || s.fixed>=size || s.fixed%1) continue;
    for(let along=Math.max(0,Math.ceil(s.start));along<=Math.min(size-1,Math.floor(s.end));along++) {
      const u=s.axis==='u'?along:s.fixed,v=s.axis==='u'?s.fixed:along;
      if(Math.abs(v-centers[u])>=1.5 || plan.crossings.includes(u)) mask[u*size+v]=1;
    }
  }
  // Preserve the public predicate's crossing-water behavior even without a
  // street record, rather than weakening the validator's independent checks.
  for(const u of plan.crossings) if(u>=0 && u<size && !(u%1))
    for(let v=Math.max(0,Math.floor(centers[u]-2));v<=Math.min(size-1,Math.ceil(centers[u]+2));v++)
      if(Math.abs(v-centers[u])<1.5) mask[u*size+v]=1;
  return (_plan:CityPlan,u:number,v:number):boolean=>
    u>=0 && v>=0 && u<size && v<size && !(u%1) && !(v%1) ? mask[u*size+v]!==0 : roadAt(plan,u,v);
}
export function districtForAsset(id: string): District {
  // Retired from FARM frontages, not discarded supplied buildings. These
  // reviewed shops/rows/barracks belong in ordinary town housing parcels.
  if (RETIRED_RURAL_FRONTAGES.includes(id)) return 'residential';
  if (/village|snow-log|wooden-utility/.test(id)) return 'village';
  if (/warehouse|workshop|factory|pumpjack|refinery/.test(id)) return 'industrial';
  return 'residential';
}
export function subdivideCityBlocks(plan: CityPlan): CitySubBlock[] {
  const result: CitySubBlock[] = [];
  const wave: { blockIndex: number; options: CitySubBlock[][]; compact: boolean[] }[] = [];
  for (const [blockIndex, b] of plan.blocks.entries()) {
    if (b.district === 'village') continue;
    const zone = (use: CitySubBlock['use'], left: number, top: number, right: number, bottom: number): CitySubBlock => ({ blockIndex, use, left, top, right, bottom });
    const anchors = plan.services.filter(s => {
      const o = plan.objects[s.objectIndex];
      return o.u >= b.left && o.u < b.right && o.v >= b.top && o.v < b.bottom;
    }).flatMap(s => [...cells(plan.objects[s.objectIndex]), ...s.driveway, ...(s.parking ?? [])]);
    const bankHasHousing = plan.blocks.some(other => other.district === 'residential' && other.right - other.left >= 4 && other.bottom - other.top >= 4 &&
      (other.top < plan.river) === (b.top < plan.river) &&
      !plan.services.some(s => { const o = plan.objects[s.objectIndex]; return o.u >= other.left && o.u < other.right && o.v >= other.top && o.v < other.bottom; }));
    if (b.district === 'industrial' && !anchors.length && bankHasHousing) { result.push(zone('industry', b.left, b.top, b.right, b.bottom)); continue; }
    const variants: CitySubBlock[][] = [];
    // Try both split axes and both sides. No sprite rotation or rescaling:
    // this is only a division of ground parcels around existing street access.
    for (const swap of [false, true]) for (const flip of [false, true]) for (const otherSide of [false, true]) {
      const l = swap ? b.top : b.left, r = swap ? b.bottom : b.right;
      const t = swap ? b.left : b.top, bot = swap ? b.right : b.bottom;
      const split = l + Math.floor((r - l) / 2), half = t + Math.floor((bot - t) / 2);
      const first: [number, number] = flip ? [split, r] : [l, split];
      const second: [number, number] = flip ? [l, split] : [split, r];
      const make = (use: CitySubBlock['use'], x0: number, y0: number, x1: number, y1: number) => swap ? zone(use, y0, x0, y1, x1) : zone(use, x0, y0, x1, y1);
      const civicHalf = otherSide ? [t, half] : [half, bot];
      const parkHalf = otherSide ? [half, bot] : [t, half];
      // Explicit coordinates avoid treating a fraction as a decoration quota.
      const midU = b.left + Math.floor((b.right - b.left) / 2), midV = b.top + Math.floor((b.bottom - b.top) / 2);
      const waterfrontTop = b.top > plan.river;
      const parts = b.form === 'quay-court' ? [
        zone('park', b.left, waterfrontTop ? b.top : midV, b.right, waterfrontTop ? midV : b.bottom),
        zone(flip ? 'civic' : 'housing', b.left, waterfrontTop ? midV : b.top, midU, waterfrontTop ? b.bottom : midV),
        zone(flip ? 'housing' : 'civic', midU, waterfrontTop ? midV : b.top, b.right, waterfrontTop ? b.bottom : midV),
      ] : b.form === 'civic-square' ? [make('civic', first[0], t, first[1], bot), make('park', second[0], t, second[1], bot)] : [
        make(b.district === 'industrial' ? 'industry' : 'housing', first[0], t, first[1], bot),
        make('park', second[0], parkHalf[0], second[1], parkHalf[1]),
        make('civic', second[0], civicHalf[0], second[1], civicHalf[1]),
      ];
      // Ordinary residential blocks need homes, not a town hall in every
      // quarter. Keep civic land at actual squares, waterfronts and services.
      if (b.district === 'residential' && b.form === 'perimeter' && !anchors.length)
        for (const z of parts) if (z.use === 'civic') z.use = 'housing';
      if (b.top > plan.river && b.form !== 'quay-court') for (const z of parts) {
        const top = b.top + b.bottom - z.bottom;
        z.bottom = b.top + b.bottom - z.top;
        z.top = top;
      }
      if (parts.some(z => z.right - z.left < 2 || z.bottom - z.top < 2)) continue;
      if (anchors.every(([u, v]) => parts.some(z => z.use === 'civic' && u >= z.left && u < z.right && v >= z.top && v < z.bottom))) variants.push(parts);
    }
    if (!variants.length) {
      // A wider service forecourt can defeat the quarter-block template on tiny
      // maps. Retain a separate bank parcel instead of merging it into the depot.
      const industrialSplits: CitySubBlock[][] = [];
      if (b.district === 'industrial' && anchors.length && !bankHasHousing) {
        for (const swap of [false, true]) for (const reverse of [false, true]) {
          const l = swap ? b.top : b.left, r = swap ? b.bottom : b.right;
          const t = swap ? b.left : b.top, bot = swap ? b.right : b.bottom;
          const make = (use: CitySubBlock['use'], a: number, c: number) => swap ? zone(use, t, a, bot, c) : zone(use, a, t, c, bot);
          const parts = reverse ? [make('industry', r - 2, r), make('civic', r - 4, r - 2), make('civic', l, r - 4)] :
            [make('industry', l, l + 2), make('civic', l + 2, l + 4), make('civic', l + 4, r)];
          if (parts.every(z => z.right - z.left >= 2 && z.bottom - z.top >= 2) &&
            anchors.every(([u, v]) => u >= parts[2].left && u < parts[2].right && v >= parts[2].top && v < parts[2].bottom)) industrialSplits.push(parts);
        }
      }
      if (industrialSplits.length) { result.push(...industrialSplits[0]); continue; }
      const splits = [
        [zone('civic', b.left, b.top, b.left + 2, b.bottom), zone('civic', b.left + 2, b.top, b.right, b.bottom)],
        [zone('civic', b.right - 2, b.top, b.right, b.bottom), zone('civic', b.left, b.top, b.right - 2, b.bottom)],
        [zone('civic', b.left, b.top, b.right, b.top + 2), zone('civic', b.left, b.top + 2, b.right, b.bottom)],
        [zone('civic', b.left, b.bottom - 2, b.right, b.bottom), zone('civic', b.left, b.top, b.right, b.bottom - 2)],
      ];
      const split = anchors.length && !bankHasHousing ? splits.find(parts =>
        parts.every(z => z.right - z.left >= 2 && z.bottom - z.top >= 2) &&
        anchors.every(([u, v]) => u >= parts[1].left && u < parts[1].right && v >= parts[1].top && v < parts[1].bottom)) : undefined;
      result.push(...(split ?? [zone(anchors.length ? 'civic' : 'housing', b.left, b.top, b.right, b.bottom)]));
      continue;
    }
    for (const selected of variants) {
    // On tiny layouts both available town blocks on a bank may house emergency
    // services. Give the bank/administration its OWN parcel in the work district,
    // rather than filling either emergency forecourt with unrelated buildings.
    if (!bankHasHousing && anchors.length) {
      const work = selected.find(z => z.use === 'industry');
      if (work && work.bottom - work.top >= 4) {
        const split = work.top + Math.floor((work.bottom - work.top) / 2);
        selected.push(zone('civic', work.left, split, work.right, work.bottom));
        work.bottom = split;
      } else if (work && work.right - work.left >= 4) {
        const split = work.left + Math.floor((work.right - work.left) / 2);
        selected.push(zone('civic', split, work.top, work.right, work.bottom));
        work.right = split;
      }
    }
    }
    const options: CitySubBlock[][] = [], compact: boolean[] = [];
    const signatures = new Set<string>();
    for (const parts of variants) {
      const signature = JSON.stringify(parts);
      if (!signatures.has(signature)) { signatures.add(signature); options.push(parts); compact.push(false); }
    }
    // Authored compact-court grammar: a genuine small shared court plus two
    // connected housing wings, not a quarter-block park in every street block.
    if (b.district === 'residential' && b.form === 'perimeter' && !anchors.length && b.right-b.left>=6 && b.bottom-b.top>=6) {
      for (const flipU of [false,true]) for (const flipV of [false,true]) {
        const parts = [zone('housing',b.left,b.top,b.right,b.bottom-3),
          zone('housing',b.left,b.bottom-3,b.right-3,b.bottom),zone('park',b.right-3,b.bottom-3,b.right,b.bottom)];
        for (const z of parts) {
          if (flipU) { const left=b.left+b.right-z.right; z.right=b.left+b.right-z.left; z.left=left; }
          if (flipV) { const top=b.top+b.bottom-z.bottom; z.bottom=b.top+b.bottom-z.top; z.top=top; }
        }
        options.push(parts); compact.push(true);
      }
    }
    wave.push({blockIndex,options,compact});
  }
  // Match facing open-space ports across shared streets. Compact blocks must
  // have a less dense neighbour; two opposing garden edges must overlap rather
  // than stop at unrelated corners. Streets/economic/service anchors stay fixed.
  const borders = wave.map(w => w.options.map(parts => {
    const b=plan.blocks[w.blockIndex], masks=[0,0,0,0];
    for (const z of parts.filter(z=>z.use==='park')) {
      if (z.left===b.left) for (let v=z.top;v<z.bottom;v++) masks[0]|=1<<(v-b.top);
      if (z.right===b.right) for (let v=z.top;v<z.bottom;v++) masks[1]|=1<<(v-b.top);
      if (z.top===b.top) for (let u=z.left;u<z.right;u++) masks[2]|=1<<(u-b.left);
      if (z.bottom===b.bottom) for (let u=z.left;u<z.right;u++) masks[3]|=1<<(u-b.left);
    }
    return masks;
  }));
  const edges: WaveEdge[]=[];
  for (let a=0;a<wave.length;a++) for (let b=a+1;b<wave.length;b++) {
    const x=plan.blocks[wave[a].blockIndex], y=plan.blocks[wave[b].blockIndex];
    if (x.district!=='residential' || y.district!=='residential') continue;
    let side=-1, other=-1, start=0, end=0, originA=0, originB=0;
    if (x.right+1===y.left || y.right+1===x.left) {
      side=x.right+1===y.left?1:0; other=1-side;
      start=Math.max(x.top,y.top); end=Math.min(x.bottom,y.bottom); originA=x.top; originB=y.top;
    } else if (x.bottom+1===y.top || y.bottom+1===x.top) {
      side=x.bottom+1===y.top?3:2; other=5-side;
      start=Math.max(x.left,y.left); end=Math.min(x.right,y.right); originA=x.left; originB=y.left;
    }
    if (side<0 || end<=start) continue;
    const span=(1<<(end-start))-1;
    const supports=wave[a].options.map((_,ai)=>{
      let mask=0;
      for (let bi=0;bi<wave[b].options.length;bi++) {
        const ap=(borders[a][ai][side]>>>(start-originA))&span, bp=(borders[b][bi][other]>>>(start-originB))&span;
        if (!(wave[a].compact[ai] && wave[b].compact[bi]) && (!ap || !bp || (ap&bp)!==0)) mask|=1<<bi;
      }
      return mask;
    });
    edges.push({a,b,supports});
  }
  const solved=collapseWave(wave.map(w=>w.options.length),edges,randomSource((plan.seed^0x4a39b17d)>>>0),wave.map(w=>w.compact.map(c=>c?2:1)));
  plan.neighborhoodWave={decisions:solved.decisions,backtracks:solved.backtracks,propagations:solved.propagations,connections:edges.length,
    blocks:wave.map((w,i)=>({blockIndex:w.blockIndex,compact:w.compact[solved.choices[i]],choice:solved.choices[i]}))};
  for (let i=0;i<wave.length;i++) result.push(...wave[i].options[solved.choices[i]]);
  return result.sort((a,b)=>a.blockIndex-b.blockIndex);
}
export function generateCity(seed: number, players: number, catalog: CityAsset[]): CityPlan {
  // Preserve rejected source art in the catalog, never force it into a city.
  catalog = catalog.filter(a => !a.runtimeExclusionReason);
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('Seed must be an unsigned 32-bit integer.');
  if (!Number.isInteger(players) || players < 2 || players > 16) throw new Error('Supported player counts: 2 through 16.');
  // Geometry is immutable during one generation. Failed packing candidates
  // must not repeatedly allocate projected foundation arrays inside Jint.
  const footprintCache = new Map<CityAsset, [number,number]>();
  const mirroredFootprintCache = new Map<CityAsset, [number,number]>();
  const buildingFootprint = (asset: CityAsset, mirrored: boolean): [number,number] => {
    const cache=mirrored?mirroredFootprintCache:footprintCache;
    let value=cache.get(asset);
    if (!value) { value=measureBuildingFootprint(asset,mirrored); cache.set(asset,value); }
    return value;
  };
  let random = randomSource(seed);
  const pick = <T>(values: T[]) => values[Math.floor(random() * values.length)];
  const size = 56 + Math.ceil((players - 2) / 2) * 8;
  const plan: CityPlan = { version: 1, seed, players, size, river: size / 2, reflected: (seed & 1) !== 0, columns: [], rows: [], crossings: [], streets: [], trees: [], gardens: [], starts: [], resources: [], objects: [], industrialCenters: [], blocks: [], parcels: [], subBlocks: [], riverReach: [0, 0], civicAprons: [], walkways: [], services: [], missingServiceArt: [] };
  // Streets vary in spacing. Bank roads join all streets on each side of the canal.
  for (let u = 5; u < size - 5; u += 8 + Math.floor(random() * 4)) plan.columns.push(u);
  // Do not squeeze an unusable sliver between the final street and the edge road.
  if (size - 5 - plan.columns[plan.columns.length - 1] < 7) plan.columns.pop();
  plan.columns.push(size - 5);
  // Share block depths across the river: independent row rolls gave one bank
  // deep city blocks and the other thin strips or giant leftover plazas.
  for (let v = 12; v < plan.river - 3; v += 8 + Math.floor(random() * 3)) plan.rows.push(v, size - v);
  plan.rows.push(6, plan.river - 3, plan.river + 3, size - 7, size - 12);
  plan.rows = [...new Set(plan.rows)].filter(v => Math.abs(v - plan.river) === 3 ||
    (Math.abs(v - (plan.river - 3)) >= 7 && Math.abs(v - (plan.river + 3)) >= 7))
    .sort((a, b) => a - b);
  // A small city's bank used to become one 12-cell-deep rural block when
  // the quay clearance discarded the intermediate row. Split that gap into
  // connected neighbourhood streets, symmetrically, outside player build land.
  const bankRows = plan.rows.filter(v => v >= 12 && v <= plan.river - 3);
  for (let i = 1; i < bankRows.length; i++) {
    const a = bankRows[i - 1], b = bankRows[i];
    if (b - a <= 11) continue;
    let middle = a + Math.floor((b - a) / 2);
    if (middle === plan.river - 9) middle--;
    plan.rows.push(middle, size - middle);
  }
  plan.rows = [...new Set(plan.rows)].sort((a, b) => a - b);
  const candidates = plan.columns.filter(u => u > size * .2 && u < size * .8);
  const bridgeCount = Math.ceil(players / 2) + 1;
  // More crossings than through-streets are valid: connect intermediate bridges
  // to the quay roads rather than cutting narrow new blocks through the city.
  const firstCrossing = candidates[0], lastCrossing = candidates[candidates.length - 1];
  plan.crossings = Array.from({ length: bridgeCount }, (_, i) => {
    const target = Math.round(firstCrossing + i * (lastCrossing - firstCrossing) / (bridgeCount - 1));
    return candidates.find(u => Math.abs(u - target) <= 1) ?? target;
  });
  for (const u of plan.crossings.filter(u => !plan.columns.includes(u)))
    plan.streets.push({ axis: 'v', fixed: u, start: plan.river - 3, end: plan.river + 3, tier: 'arterial' });
  // Main bridge approaches run through; local streets end at junctions instead
  // of projecting every block boundary into a complete rural grid.
  for (const [i, u] of plan.columns.entries()) {
    if (i === 0 || i === plan.columns.length - 1) continue;
    const arterial = plan.crossings.includes(u);
    plan.streets.push({ axis: 'v', fixed: u, start: arterial ? 6 : 12, end: arterial ? size - 7 : size - 12, tier: arterial ? 'arterial' : 'local' });
  }
  for (const v of plan.rows) {
    const approach = v === 6 || v === size - 7;
    const arterial = Math.abs(v - plan.river) === 3 || Math.abs(v - size / 4) < 4 || Math.abs(v - size * 3 / 4) < 4;
    const trim = !approach && !arterial && plan.columns.length > 6;
    const pairedRow = plan.rows.indexOf(Math.min(v, size - v));
    plan.streets.push({ axis: 'u', fixed: v,
      // Overshoot the logical diamond; exporters clip to the actual rectangular
      // playable map edge. Main approach roads must not end in a snowfield.
      start: approach ? -size : plan.columns[trim && pairedRow % 2 ? 2 : 1],
      end: approach ? size * 2 : plan.columns[plan.columns.length - (trim && !(pairedRow % 2) ? 3 : 2)],
      tier: approach ? 'approach' : arterial ? 'arterial' : 'local' });
  }
  // Plan districts and their parcels before placing any actors. River geometry
  // must already be final when starts, services and foundations are checked.
  const west = (seed & 1) === 0;
  plan.industrialCenters = [[plan.columns[west ? 2 : plan.columns.length - 3] + 2, plan.river - 9], [plan.columns[west ? 2 : plan.columns.length - 3] + 2, plan.river + 9]];
  const rows = [10, ...plan.rows.filter(v => v >= 12 && v <= size - 12), size - 10];
  for (let xi = 0; xi < plan.columns.length - 1; xi++) for (let yi = 0; yi < rows.length - 1; yi++) {
    const left = plan.columns[xi] + 1, right = plan.columns[xi + 1];
    const top = rows[yi] + 1, bottom = rows[yi + 1];
    if (top <= plan.river + 1 && bottom >= plan.river - 1) continue;
    // Classify the parcel inside the outer town street, not an arbitrary
    // 15-cell strip: on 2–4P that strip swallowed practically all housing.
    const fringe = left < 12 || right > size - 12 || top < 13 || bottom > size - 12;
    // A working compound is an actual block, not a radius that swallows most
    // of the residential core on smaller maps.
    const industrial = plan.industrialCenters.some(([u, v]) => u >= left && u < right && v >= top && v < bottom);
    const district: District = industrial ? 'industrial' : fringe ? 'village' : 'residential';
    const waterfront = bottom === plan.river - 3 || top === plan.river + 4;
    const villageLane = bottom - top >= 3 && right - left >= 3 && plan.streets.some(s => s.axis === 'u' ? (s.fixed === bottom || s.fixed === top - 1) && s.start < right && s.end >= left :
      (s.fixed === right || s.fixed === left - 1) && s.start < bottom && s.end >= top);
    const form: CityBlock['form'] = district === 'village' ? (villageLane ? 'village-lanes' : 'open-land') : district === 'industrial' ? 'industrial-yard' :
      waterfront && right - left >= 7 && bottom - top >= 6 && (xi + seed) % 3 === 0 ? 'quay-court' : 'perimeter';
    plan.blocks.push({ left, right, top, bottom, district, form });
  }
  // A larger supplied industrial kit needs actual land, not industrial actors
  // squeezed into residential courtyards. Add one adjoining fringe compound per
  // existing objective campus before parcels are planned; never replace housing.
  const industrialFamilies = catalog.filter(a => ['building', 'building-group'].includes(a.category) && districtForAsset(a.id) === 'industrial').length;
  if (industrialFamilies > 10) for (const campus of plan.blocks.filter(b => b.district === 'industrial')) {
    const annex = plan.blocks.filter(b => b.district === 'village' && b.right - b.left >= 5 && b.bottom - b.top >= 4 &&
      (b.top < plan.river) === (campus.top < plan.river))
      .sort((a, b) => Math.abs(a.left + a.right - campus.left - campus.right) + Math.abs(a.top + a.bottom - campus.top - campus.bottom) -
        Math.abs(b.left + b.right - campus.left - campus.right) - Math.abs(b.top + b.bottom - campus.top - campus.bottom) ||
        a.left - b.left || (campus.top < plan.river ? a.top - b.top : b.bottom - a.bottom))[0];
    if (annex) { annex.district = 'industrial'; annex.form = 'industrial-yard'; }
  }
  // Where a local road actually ends, there is no reason to retain two fake
  // street-facing blocks. Join the parcels into a longer shared courtyard.
  for (let i = 0; i < plan.blocks.length; i++) {
    const upper = plan.blocks[i];
    if (upper.form !== 'perimeter') continue;
    const next = plan.blocks.findIndex(lower => lower.form === 'perimeter' && lower.left === upper.left && lower.right === upper.right &&
      lower.top === upper.bottom + 1 && lower.bottom - upper.top <= 22);
    if (next < 0 || plan.streets.some(s => s.axis === 'u' && s.fixed === upper.bottom && s.start < upper.right && s.end > upper.left)) continue;
    upper.bottom = plan.blocks[next].bottom;
    plan.blocks.splice(next, 1);
  }
  for (const [blockIndex, block] of plan.blocks.entries()) {
    const { left, right, top, bottom, district, form } = block;
    if (district !== 'residential') continue;
    const openTop = form === 'quay-court' && top > plan.river;
    const openBottom = form === 'quay-court' && bottom < plan.river;
    const parcel = (u: number, v: number, width: number, height: number, mirrored: boolean, street: string) => {
      if (u < left || u + width > right || v < top || v + height > bottom) return;
      plan.parcels.push({ u, v, width, height, mirrored, street, blockIndex });
    };
    // Prefer continuous two-cell street fronts, with occasional broad plots;
    // avoid reserving a full empty cell beside every second short building.
    // Three-cell plots accommodate long apartment facades without shrinking art.
    function frontagePlots(start: number, end: number): [number, number][] {
      const plots: [number, number][] = [];
      for (let at = start; at + 2 <= end;) {
        const remaining = end - at;
        const span = remaining === 3 ? 3 : 2;
        plots.push([at, span]); at += span;
      }
      return plots;
    }
    for (const [u, span] of frontagePlots(left, right)) {
      if (!openTop) parcel(u, top, span, 2, false, `row:${top - 1}`);
      if (!openBottom && bottom - top >= 5) parcel(u, bottom - 2, span, 2, false, `row:${bottom}`);
    }
    for (const [v, span] of frontagePlots(top + (openTop ? 0 : 3), bottom - (openBottom ? 0 : 2))) {
      parcel(left, v, 2, span, true, `column:${left - 1}`);
      if (right - left >= 5) parcel(right - 2, v, 2, span, true, `column:${right}`);
    }
    // Deep joined blocks can contain a secondary residential wing. Keep two
    // clear cells between it and each perimeter wing, and open ends for access.
    // These are planned parcels, not a late scatter pass over reserved gardens.
    if (form === 'perimeter' && right - left >= 10 && bottom - top >= 10) {
      const u = Math.floor((left + right - 2) / 2);
      for (const [v, span] of frontagePlots(top + 4, bottom - 4))
        parcel(u, v, 2, span, true, `court:${blockIndex}`);
    }
    if (form === 'quay-court') {
      plan.civicAprons.push([left + 2, openTop ? top : top + 2, right - 2, openBottom ? bottom : bottom - 2]);
      plan.gardens.push([left + 2, top + 2, right - 2, bottom - 2]);
    }
  }
  // Each bank receives a corresponding civic/garden centre near the bridge.
  // Reserve it before services and landmarks so it cannot become a random gap.
  const squares: CityBlock[] = [];
  for (const side of [0, 1]) {
    const targetU = plan.crossings[Math.floor(plan.crossings.length / 2)];
    const candidates = plan.blocks.filter(b => b.district === 'residential' && b.right - b.left >= 7 && b.bottom - b.top >= 6 &&
      (side === 0 ? b.bottom < plan.river : b.top > plan.river));
    const score = (b: CityBlock) => Math.abs((b.left + b.right) / 2 - targetU) + Math.abs((b.top + b.bottom) / 2 - plan.river);
    const square = candidates.sort((a, b) => score(a) - score(b))[0];
    if (!square) continue;
    square.form = 'civic-square'; squares.push(square);
    const index = plan.blocks.indexOf(square);
    plan.parcels = plan.parcels.filter(p => p.blockIndex !== index);
    plan.civicAprons = plan.civicAprons.filter(([l, t, r, b]) => !(l >= square.left && r <= square.right && t >= square.top && b <= square.bottom));
    plan.gardens = plan.gardens.filter(([l, t, r, b]) => !(l >= square.left && r <= square.right && t >= square.top && b <= square.bottom));
    plan.civicAprons.push([square.left + 2, square.top + 2, square.right - 2, square.bottom - 2]);
    plan.gardens.push([square.left + 2, square.top + 2, square.right - 2, square.bottom - 2]);
  }
  const town = plan.blocks.filter(b => b.district !== 'village');
  plan.riverReach = [Math.min(...town.map(b => b.left - 1), ...plan.crossings.map(u => u - 1)), Math.max(...town.map(b => b.right), ...plan.crossings.map(u => u + 1))];
  const reserved = new Set<string>();
  // Quay courts are public spaces, not failed building placements. Keep them
  // free of houses and parked cars before services and landmarks are placed.
  for (const [left, top, right, bottom] of plan.civicAprons)
    for (let u = left; u < right; u++) for (let v = top; v < bottom; v++) reserved.add(key(u, v));
  // Preserve the established approach clearance while placing town anchors.
  // Final starts/fields are assigned around those anchors below: moving a field
  // must not move a service station and reroll the town's subsequent frontages.
  const approachLand = new Set<string>();
  for(let side=0;side<2;side++) {
    const count=side===0?Math.ceil(players/2):Math.floor(players/2);
    for(let i=0;i<count;i++) {
      const u=Math.round((i+.5)*size/count), v=side===0?6:size-7, oreV=side===0?2:size-3;
      for(let du=-4;du<=4;du++) for(let dv=-4;dv<=4;dv++) approachLand.add(key(u+du,v+dv));
      for(let du=-2;du<=2;du++) for(let dv=-2;dv<=2;dv++) approachLand.add(key(u+du,oreV+dv));
    }
  }
  for(const k of approachLand) reserved.add(k);
  // Streets/crossings are complete and immutable during all actor placement.
  const roadAt=cachedRoadLookup(plan);
  const urbanAt=cachedUrbanLookup(plan);
  const riverCenterAt=cachedRiverLookup(plan);
  const waterAt=(p:CityPlan,u:number,v:number)=>Math.abs(v-riverCenterAt(p,u))<1.5;
  const structures = catalog.filter(a => ['building', 'building-group'].includes(a.category) && !a.runtimeExclusionReason);
  const special = new Set([...residentialIncomeAssets, 'urban-refinery-plant', 'soviet-district-bank', 'soviet-oil-pumpjack', 'soviet-compact-refinery', 'soviet-oil-pumpjack-yard', 'soviet-refinery-powerhouse']);
  const civicAssets = structures.filter(a => a.id.startsWith('soviet-civic-') || a.civicRole);
  const landmarks = civicAssets.filter(a => !a.civicRole && a.id !== 'soviet-civic-service-station' && a.id !== 'soviet-civic-bridge-keeper');
  const ordinary = structures.filter(a => !special.has(a.id) && !civicAssets.includes(a));
  const pools = Object.fromEntries((['residential', 'industrial', 'village'] as District[]).map(d => [d, ordinary.filter(a => districtForAsset(a.id) === d)])) as Record<District, CityAsset[]>;
  for (const pool of Object.values(pools)) if (!pool.length) throw new Error('Missing district building assets.');
  const buildingUse = new Map<string, number>();
  const buildingBankUse = new Set<string>();
  const bankCounts = new Map<string, number>();
  let placementBank: number | undefined;
  const useCount = (id: string) => placementBank === undefined ? buildingUse.get(id) ?? 0 : bankCounts.get(`${placementBank}:${id}`) ?? 0;
  // Balance original source families, not reflected variants. Failed placements
  // never consume a turn; otherwise large or awkward buildings silently vanish.
  function leastUsed(pool: CityAsset[]) {
    return pool.map(asset => ({ asset, count: useCount(asset.id), tie: random() }))
      .sort((a, b) => a.count - b.count || a.tie - b.tie).map(entry => entry.asset);
  }
  // Reviewed silhouettes, not filenames: several old "village" cuts are urban
  // apartment blocks/barracks. They must never become rural frontage filler.
  const ruralHomes = structures.filter(a => RURAL_HOMES.includes(a.id));
  const ruralSheds = structures.filter(a => ['village-barn','village-livestock-stable'].includes(a.id));
  const ruralDetails = catalog.filter(a => a.ruralOnly && a.category === 'yard-prop');
  plan.ruralCompounds = [];
  // Keep the inward-facing top row's shared access band out of side-wing
  // parcels. Door routing must not silently consume the next planned house lot.
  const plannedParcelCells = new Set<string>();
  for (const p of plan.parcels) for (let u = p.u; u < p.u + p.width; u++) for (let v = p.v; v < p.v + p.height; v++)
    plannedParcelCells.add(key(u, v));
  const streetRows=new Map<number,CityStreet[]>(),streetColumns=new Map<number,CityStreet[]>();
  for(const s of plan.streets) {
    const index=s.axis==='u'?streetRows:streetColumns;
    const list=index.get(s.fixed);
    if(list) list.push(s);else index.set(s.fixed,[s]);
  }
  function roadClear(asset:CityAsset,o:CityObject):boolean {
    const b=buildingRoadBounds(asset,o);
    for(let fixed=Math.ceil(b[0]-.44);fixed<=Math.floor(b[2]+.44);fixed++)
      for(const s of streetColumns.get(fixed)??[]) if(supportHitsStreet(b,s)) return false;
    for(let fixed=Math.ceil(b[1]-.44);fixed<=Math.floor(b[3]+.44);fixed++)
      for(const s of streetRows.get(fixed)??[]) if(supportHitsStreet(b,s)) return false;
    return true;
  }
  // Store zone references, not copies: later civic-to-park conversions remain
  // visible without rescanning every zone for every packing/path candidate.
  const zoneAt=new Map<number,CitySubBlock>();
  const occupied = new Set<string>();
  const entrances = new Set<string>();
  const emergencyClearance = new Set<string>();
  const within = (u: number, v: number) => u >= 0 && v >= 0 && u < size && v < size;
  function place(asset: CityAsset, u: number, v: number, district: District, mirrored: boolean, building: boolean, protectParcels = false, ownParcel?: CityParcel): boolean {
    // A landmark is a destination, not a repeatable frontage filler.
    if (building && landmarks.includes(asset) && (buildingUse.get(asset.id) ?? 0) >= (/government|columned/.test(asset.id) ? 1 : 2)) return false;
    const [width, height] = building ? buildingFootprint(asset, mirrored) : [1, 1];
    if (u<0 || v<0 || u+width>size || v+height>size) return false;
    for (let x=u;x<u+width;x++) for (let y=v;y<v+height;y++) {
      const k=key(x,y);
      if (occupied.has(k) || emergencyClearance.has(k) || (building && reserved.has(k))) return false;
    }
    // Horizontal reflection swaps the isometric ground axes, not just the PNG.
    const facesU = asset.frontage === 'u' ? !mirrored : mirrored;
    const entrance: [number, number] = facesU ? [u + width, v + Math.floor(height / 2)] : [u + Math.floor(width / 2), v + height];
    const object: CityObject = { asset: asset.id, u, v, width, height, mirrored, district, ...(building ? { entrance } : {}), ...(asset.civicRole ? { civicRole: asset.civicRole } : {}) };
    if (building && district === 'village' && plan.subBlocks.some(z => u < z.right && u + width > z.left && v < z.bottom && v + height > z.top)) return false;
    if (building && plan.subBlocks.length && district !== 'village') {
      const use = district === 'industrial' ? 'industry' : civicAssets.includes(asset) || asset.id === 'soviet-district-bank' ? 'civic' : 'housing';
      const zone = zoneAt.get(u*size+v);
      if (!zone || !(zone.use===use || (asset.id==='soviet-district-bank' && zone.use==='housing')) || u+width>zone.right || v+height>zone.bottom) return false;
      // A fire/police campus is not spare space for a bank or bridge-keeper hut.
      if (use === 'civic' && !asset.civicRole && plan.services.some(s => {
        const o = plan.objects[s.objectIndex];
        return o.u >= zone.left && o.u < zone.right && o.v >= zone.top && o.v < zone.bottom;
      })) return false;
    }
    if(building && !roadClear(asset,object)) return false;
    const footprint = cells(object);
    if (footprint.some(([x, y]) => !within(x, y) || waterAt(plan, x, y) || (building && Math.abs(y - riverCenterAt(plan, x)) < 3) || roadAt(plan, x, y) || occupied.has(key(x, y)) || emergencyClearance.has(key(x, y)) || (reserved.has(key(x, y)) && !(asset.category === 'prop' && plan.civicAprons.some(([l, t, r, b]) => x >= l && x < r && y >= t && y < b)) && !(asset.category === 'park-furniture' && plan.subBlocks.some(z => z.use === 'park' && x >= z.left && x < z.right && y >= z.top && y < z.bottom))) || entrances.has(key(x, y)))) return false;
    const access: [number, number][] = [];
    if (building) {
      // Find a short shared courtyard lane to a road. A straight-only approach
      // would reserve an entire frontage and unnecessarily erase later buildings.
      const own = new Set(footprint.map(([x, y]) => key(x, y)));
      const queue: [number, number][] = [entrance];
      const parent = new Map<string, [number, number] | null>([[key(...entrance), null]]);
      let end: [number, number] | undefined;
      for (let i = 0; i < queue.length && i < 256; i++) {
        const [x, y] = queue[i];
        if (!within(x, y) || waterAt(plan, x, y) || occupied.has(key(x, y)) || own.has(key(x, y)) ||
          (protectParcels && plannedParcelCells.has(key(x, y)) && !entrances.has(key(x, y)) && !(ownParcel &&
            x >= ownParcel.u && x < ownParcel.u + ownParcel.width && y >= ownParcel.v && y < ownParcel.v + ownParcel.height))) continue;
        // Every existing entrance cell already belongs to a street-connected
        // route. Reuse it instead of carving parallel paths into a paved plaza.
        if (roadAt(plan, x, y) || entrances.has(key(x, y))) { end = [x, y]; break; }
        for (const next of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]] as [number, number][]) {
          const k = key(...next);
          if (!parent.has(k)) { parent.set(k, [x, y]); queue.push(next); }
        }
      }
      if (!end) return false;
      for (let point: [number, number] | null = end; point; point = parent.get(key(...point))!) access.push(point);
    }
    footprint.forEach(([x, y]) => occupied.add(key(x, y)));
    access.forEach(([x, y]) => entrances.add(key(x, y)));
    plan.objects.push(object);
    if (building) {
      buildingUse.set(asset.id, (buildingUse.get(asset.id) ?? 0) + 1);
      const bankKey = `${v < plan.river ? 0 : 1}:${asset.id}`;
      buildingBankUse.add(bankKey);
      bankCounts.set(bankKey, (bankCounts.get(bankKey) ?? 0) + 1);
    }
    return true;
  }
  const nearCells=new Map<string,Set<number>>();
  function near(assetId: string, u: number, v: number, district: District, required = true): boolean {
    const asset = structures.find(a => a.id === assetId);
    if (!asset) throw new Error(`Missing civic/industrial asset: ${assetId}`);
    const mirrored = random() < .5;
    if (district === 'village' || !plan.subBlocks.length) {
      for (let radius = 0; radius <= 7; radius++) for (let du = -radius; du <= radius; du++) for (let dv = -radius; dv <= radius; dv++)
        if (Math.abs(du) + Math.abs(dv) === radius && place(asset, u + du, v + dv, district, mirrored, true)) return true;
    } else {
      const use = district === 'industrial' ? 'industry' : residentialIncomeAssets.includes(assetId) ? 'housing' : 'civic';
      const cacheKey=use+':'+(assetId==='soviet-district-bank')+':'+(v<plan.river);
      let eligible=nearCells.get(cacheKey);
      if(!eligible) {
        eligible=new Set<number>();
        for(const z of plan.subBlocks) if((z.use===use || (assetId==='soviet-district-bank' && z.use==='housing')) && (z.top<plan.river)===(v<plan.river))
          for(let x=z.left;x<z.right;x++) for(let y=z.top;y<z.bottom;y++) eligible.add(x*size+y);
        nearCells.set(cacheKey,eligible);
      }
      // Same distance/x/y ordering as sorting every candidate for each income
      // building, without repeated coordinate arrays and Jint sort callbacks.
      for(const flip of [mirrored,!mirrored]) for(let radius=0;radius<size*2;radius++)
        for(let x=Math.max(0,u-radius);x<=Math.min(size-1,u+radius);x++) {
          const dy=radius-Math.abs(x-u), low=v-dy, high=v+dy;
          if(low>=0 && low<size && eligible.has(x*size+low) && place(asset,x,low,district,flip,true)) return true;
          if(dy && high>=0 && high<size && eligible.has(x*size+high) && place(asset,x,high,district,flip,true)) return true;
        }
    }
    // A compact town may now reach the former service-station search point.
    // Find a real fringe plot on the same bank, not an arbitrary seven-cell
    // radius that fails once those former village blocks become housing.
    if (district === 'village') {
      const plots = plan.blocks.filter(b => b.district === 'village' && (b.top < plan.river) === (v < plan.river))
        .sort((a, b) => Math.abs(a.left - u) + Math.abs(a.top - v) - Math.abs(b.left - u) - Math.abs(b.top - v));
      for (const flip of [mirrored, !mirrored]) {
        const [w, h] = buildingFootprint(asset, flip);
        for (const b of plots) for (let x = b.left; x + w <= b.right; x++) for (let y = b.top; y + h <= b.bottom; y++)
          if (place(asset, x, y, district, flip, true)) return true;
      }
    }
    if (required) throw new Error(`No connected parcel for ${assetId}`);
    return false;
  }
  // Emergency services are requirements, not random civic decorations. Their
  // two-cell-wide apron must reach a street directly, with the actual garage
  // facade facing it (the supplied police and fire buildings face different axes).
  for (const role of ['fire', 'police'] as const) {
    const assets = structures.filter(a => a.civicRole === role);
    if (!assets.length) { plan.missingServiceArt.push(role); continue; }
    const wanted = players <= 8 ? 1 : 2;
    for (let i = 0; i < wanted; i++) {
      const asset = assets[(seed + i) % assets.length];
      if (asset.size[0] < 150 || !asset.frontage) throw new Error(`Emergency asset needs a reviewed two-cell foundation and garage facing: ${asset.id}`);
      // Corresponding side-street plots need no invented rear-facing artwork.
      const mirrored = asset.frontage !== 'u';
      // Small cities get one service campus per bank, not both on one bank.
      const side = wanted === 2 ? i : (seed + (role === 'police' ? 1 : 0)) % 2;
      let placed = false;
      const facesU = asset.frontage === 'u' ? !mirrored : mirrored;
      const targetU = size * (role === 'fire' ? (side ? .67 : .33) : (side ? .33 : .67));
      const targetV = size * (side ? .7 : .3) - .5;
      const candidates: [number, number][] = [];
      for (const street of facesU ? plan.columns : plan.rows) for (let along = 14; along < size - 16; along++) {
        const u = facesU ? street - 4 : along, v = facesU ? along : street - 4;
        if (u < 12 || u + 2 > size - 12 || v < 12 || v + 2 > size - 12 ||
          (side === 0 ? v + 4 >= plan.river - 2 : v <= plan.river + 3)) continue;
        candidates.push([u, v]);
      }
      candidates.sort((a, b) => (Math.abs(a[0] - targetU) + Math.abs(a[1] - targetV)) -
        (Math.abs(b[0] - targetU) + Math.abs(b[1] - targetV)) || a[0] - b[0] || a[1] - b[1]);
      for (const [u, v] of candidates) {
        const driveway: [number, number][] = [], roadConnection: [number, number][] = [];
        for (let lane = 0; lane < 2; lane++) {
          for (let depth = 2; depth < 4; depth++) driveway.push(facesU ? [u + depth, v + lane] : [u + lane, v + depth]);
          roadConnection.push(facesU ? [u + 4, v + lane] : [u + lane, v + 4]);
        }
        if (!roadConnection.every(([x, y]) => roadAt(plan, x, y)) ||
          [...driveway, ...roadConnection].some(([x, y]) => !within(x, y) || waterAt(plan, x, y) || occupied.has(key(x, y)) || reserved.has(key(x, y)) || emergencyClearance.has(key(x, y)))) continue;
        const blockIndex = plan.blocks.findIndex(b => b.district !== 'village' && b.form !== 'quay-court' && u >= b.left && v >= b.top &&
          u + (facesU ? 4 : 2) <= b.right && v + (facesU ? 2 : 4) <= b.bottom);
        if (blockIndex < 0 || plan.services.some(s => {
          const o = plan.objects[s.objectIndex], b = plan.blocks[blockIndex];
          return o.u >= b.left && o.u < b.right && o.v >= b.top && o.v < b.bottom;
        })) continue;
        // Two dedicated parking cells beside, NEVER inside, the two-lane exit.
        const block = plan.blocks[blockIndex];
        // The provisional central plaza is repartitioned below. It may supply
        // parking, but spawn/resources, occupied sites and real exits stay reserved.
        const parkingOptions = [
          [[1, 2], [3, 2]], [[1, -1], [3, -1]],
          [[3, -1], [3, 2]], [[2, -1], [2, 2]],
        ];
        const parking = parkingOptions.map(points => points.map(([depth, lateral]) =>
          facesU ? [u + depth, v + (side ? 1 - lateral : lateral)] : [u + lateral, v + depth]) as [number, number][])
          .find(points => points.every(([x, y]) => x >= block.left && x < block.right && y >= block.top && y < block.bottom &&
            !waterAt(plan, x, y) && !roadAt(plan, x, y) && !occupied.has(key(x, y)) &&
            (!reserved.has(key(x, y)) || plan.civicAprons.some(([l, t, r, b]) => x >= l && x < r && y >= t && y < b)) &&
            !entrances.has(key(x, y)) && !emergencyClearance.has(key(x, y))));
        if (!parking) continue;
        parking.forEach(([x, y]) => occupied.add(key(x, y)));
        if (!place(asset, u, v, 'residential', mirrored, true)) {
          parking.forEach(([x, y]) => occupied.delete(key(x, y)));
          continue;
        }
        for (const point of [...driveway, ...roadConnection]) emergencyClearance.add(key(...point));
        for (const point of driveway) reserved.add(key(...point));
        plan.civicAprons.push(facesU ? [u + 2, v, u + 4, v + 2] : [u, v + 2, u + 2, v + 4]);
        plan.services.push({ role, objectIndex: plan.objects.length - 1, driveway, roadConnection, parking, vehicleObjectIndices: [] });
        placed = true; break;
      }
      if (!placed) throw new Error(`No street-facing ${role} parcel on bank ${side}`);
    }
  }
  // Allocate coherent land uses BEFORE houses, institutions and decoration.
  // Service garages are fixed street-facing anchors; choose a partition around
  // them, never route a park through their operational forecourt.
  plan.subBlocks = subdivideCityBlocks(plan);
  for(const z of plan.subBlocks) for(let u=z.left;u<z.right;u++) for(let v=z.top;v<z.bottom;v++) zoneAt.set(u*size+v,z);
  for (const [l, t, r, b] of plan.civicAprons)
    for (let u = l; u < r; u++) for (let v = t; v < b; v++) reserved.delete(key(u, v));
  plan.civicAprons = plan.services.map(s => {
    const court = [...s.driveway, ...(s.parking ?? [])];
    const xs = court.map(p => p[0]), ys = court.map(p => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1];
  });
  for (const site of plan.services) {
    const station = plan.objects[site.objectIndex];
    const stationArt = catalog.find(a => a.id === station.asset)!;
    const facesU = stationArt.frontage === 'u' ? !station.mirrored : station.mirrored;
    const vehicles = catalog.filter(a => a.category === 'service-vehicle' && a.serviceVehicleRole === site.role && !a.runtimeExclusionReason);
    for (const [i, [u, v]] of (site.parking ?? []).entries()) {
      occupied.delete(key(u, v)); // Replace this site's temporary parking reservation.
      if (!vehicles.length) continue; // Older source catalogs have no substitutes.
      const vehicle = vehicles[i % vehicles.length];
      const mirror = vehicle.frontage === 'u' ? !facesU : facesU;
      if (!place(vehicle, u, v, 'residential', mirror, false)) throw new Error('Reserved service parking is blocked');
      site.vehicleObjectIndices!.push(plan.objects.length - 1);
    }
  }
  plan.gardens = plan.subBlocks.filter(z => z.use === 'park').map(z => [z.left, z.top, z.right, z.bottom]);
  plan.parcels = plan.parcels.filter(p => plan.subBlocks.some(z => z.use === 'housing' && p.u >= z.left && p.v >= z.top && p.u + p.width <= z.right && p.v + p.height <= z.bottom));
  // Materialize the chosen grammar's house-to-court connections as real
  // frontage parcels BEFORE actor packing. Merely choosing a smaller court
  // while keeping only the old outer plots left its housing wings half empty.
  for (const z of plan.subBlocks.filter(z => z.use === 'housing')) {
    for (const court of plan.subBlocks.filter(p => p.blockIndex === z.blockIndex && p.use === 'park')) {
      const south = z.bottom === court.top, east = z.right === court.left;
      if (!south && !east) continue; // Supplied facades face +u/+v; no invented rear art.
      const start = south ? Math.max(z.left,court.left) : Math.max(z.top,court.top);
      const end = south ? Math.min(z.right,court.right) : Math.min(z.bottom,court.bottom);
      for (let at=start;at+2<=end;) {
        const span=end-at===3?3:2;
        const p: CityParcel = south ? {u:at,v:z.bottom-2,width:span,height:2,mirrored:false,street:`garden-front:${z.blockIndex}`,blockIndex:z.blockIndex} :
          {u:z.right-2,v:at,width:2,height:span,mirrored:true,street:`garden-front:${z.blockIndex}`,blockIndex:z.blockIndex};
        if (p.u>=z.left && p.v>=z.top && !plan.parcels.some(q=>q.u<p.u+p.width && q.u+q.width>p.u && q.v<p.v+p.height && q.v+q.height>p.v)) plan.parcels.push(p);
        at+=span;
      }
    }
  }
  // Frontages on the NEW internal boundary are just as real as street fronts.
  for (const z of plan.subBlocks.filter(z => z.use === 'housing')) {
    for (let v = z.top + 3; v + 3 <= z.bottom - 2; v += 3) {
      const p = { u: z.right - 2, v, width: 2, height: 3, mirrored: true, street: `neighborhood:${z.blockIndex}`, blockIndex: z.blockIndex };
      if (!plan.parcels.some(q => q.blockIndex === p.blockIndex && q.u < p.u + p.width && q.u + q.width > p.u && q.v < p.v + p.height && q.v + q.height > p.v)) plan.parcels.push(p);
    }
  }
  plannedParcelCells.clear();
  for (const p of plan.parcels) for (let u = p.u; u < p.u + p.width; u++) for (let v = p.v; v < p.v + p.height; v++) plannedParcelCells.add(key(u, v));
  // One neutral bank and residential income objective per player. Counts are
  // town-wide opportunities, not pre-owned buildings. Spread across each bank.
  for (let side=0;side<2;side++) {
    const count=side===0?Math.ceil(players/2):Math.floor(players/2);
    for(let i=0;i<count;i++) {
      const u=Math.round(12+(size-24)*(i+.5)/count);
      near('soviet-district-bank',u,plan.river+(side?4:-6),'residential');
      const commerce=residentialIncomeAssets[(seed+i)%residentialIncomeAssets.length];
      if(structures.some(a=>a.id===commerce))
        near(commerce,u,side?size-20:18,'residential');
    }
  }
  if (structures.some(a => a.id === 'soviet-civic-bridge-keeper'))
    for (let i = 0; i < (players <= 8 ? 1 : 2); i++) {
      const side = (i + seed) % 2;
      near('soviet-civic-bridge-keeper', plan.crossings[1] - 3, plan.river + (side ? 4 : -5), 'residential');
    }
  for (const [side, [u, v]] of plan.industrialCenters.entries()) {
    // At least one industrial objective per player, with both roles retained
    // on compact maps (still no more than two per player).
    const refineries = ['soviet-compact-refinery','soviet-refinery-powerhouse','urban-refinery-plant'].filter(id=>structures.some(a=>a.id===id));
    const refinery = refineries[(seed+side)%refineries.length];
    const pumpjack = side !== (seed & 1) && structures.some(a => a.id === 'soviet-oil-pumpjack-yard') ? 'soviet-oil-pumpjack-yard' : 'soviet-oil-pumpjack';
    // Reserve the elongated pumpjack first. A compact refinery in the middle
    // of a narrow work parcel can otherwise split all remaining four-cell runs.
    const count=Math.max(2,side===0?Math.ceil(players/2):Math.floor(players/2));
    for(let i=0;i<count;i++) {
      const targetU=Math.round(12+(size-24)*(i+.5)/count);
      near(i%2===0?pumpjack:refinery,targetU,v,'industrial');
    }
  }
  // Motor-service buildings belong on approach roads, not among the formal
  // civic wings framing the central garden.
  if (structures.some(a => a.id === 'soviet-civic-service-station'))
    for (let side = 0; side < (players <= 8 ? 1 : 2); side++)
      near('soviet-civic-service-station', plan.crossings[side ? plan.crossings.length - 1 : 0] + 2,
        side ? size - 16 : 14, 'village');
  // Civic silhouettes are occasional landmarks, never repeated apartment rows.
  for (let i = 0; i < Math.min(players <= 8 ? 2 : 3, landmarks.length); i++) {
    const square = squares[i % squares.length];
    if (!near(landmarks[(seed + i) % landmarks.length].id, square ? square.left : plan.crossings[i % plan.crossings.length] + 2,
      square ? square.top : plan.river + (i % 2 ? -10 : 7), 'residential', false)) continue;
    const landmark = plan.objects[plan.objects.length - 1];
    const [eu, ev] = landmark.entrance!;
    const apron: [number, number, number, number] = [eu, ev, eu + 1, ev + 1];
    plan.civicAprons.push(apron);
    for (let u = apron[0]; u < apron[2]; u++) for (let v = apron[1]; v < apron[3]; v++) reserved.add(key(u, v));
  }
  // City -> field -> player. Keep the approved town anchors, roads and entrances
  // clear; use their actual occupancy rather than displacing a service station.
  for(const k of approachLand) reserved.delete(k);
  for(let side=0;side<2;side++) {
    const count=side===0?Math.ceil(players/2):Math.floor(players/2);
    for(let i=0;i<count;i++) {
      const u=Math.round((i+.5)*size/count), v=side===0?3:size-4;
      plan.starts.push([u,v]);
      for(let du=-4;du<=4;du++) for(let dv=-4;dv<=4;dv++) reserved.add(key(u+du,v+dv));
      const oreV=side===0?9:size-10, facing=side===0?1:-1;
      const candidates:[number,number][]=[];
      for(let x=u-6;x<=u+6;x++) for(let y=oreV-3;y<=oreV+3;y++)
        if(x>=0 && x<size && y>6 && y<size-7 && (side===0?y<12:y>size-12) &&
          !occupied.has(key(x,y)) && !entrances.has(key(x,y)) && !roadAt(plan,x,y)) candidates.push([x,y]);
      candidates.sort((a,b)=>(a[0]-u)**2+(a[1]-oreV)**2-(b[0]-u)**2-(b[1]-oreV)**2 ||
        Math.abs(a[0]-u)-Math.abs(b[0]-u) || facing*(a[1]-b[1]) || a[0]-b[0]);
      if(candidates.length<25) throw new Error('Insufficient road-free starting resource land');
      for(const point of candidates.slice(0,25)) { plan.resources.push(point); reserved.add(key(...point)); }
    }
  }
  // A square gets one institutional anchor, not two automatic monumental
  // corner wings. Empty civic parcels are assigned below.
  // Track original families across block boundaries and both sides of a street.
  // A reflection is an orientation, never a second architectural family.
  const streetFamilies = new Map<string, string[]>();
  const residentialUse = new Map<string, number>();
  function placeFrontage(parcel: CityParcel, candidates = pools.residential) {
    const { u, v, mirrored, street } = parcel;
    const history = streetFamilies.get(street) ?? [];
    // Prefer lower silhouettes at the outer town street, with taller wings
    // behind them. This is source selection, never scaling approved artwork.
    const outerFront = Math.min(v, size - v - parcel.height + 1) <= 14;
    const gardenFront = plan.subBlocks.some(z => z.use==='park' && u+parcel.width>=z.left && u<=z.right && v+parcel.height>=z.top && v<=z.bottom);
    const ranked = candidates.filter(asset => {
      const block = plan.blocks[parcel.blockIndex];
      const inwardFacing = parcel.street.startsWith('court:') || parcel.street.startsWith('garden-front:') || (mirrored ? u === block.left : v === block.top);
      // These sources include a front play yard: face that yard into the block,
      // not into the continuous street wall. Do not crop or repaint the source.
      if (asset.id.startsWith('soviet-courtyard-apartments-') && !inwardFacing) return false;
      const [width, height] = buildingFootprint(asset, mirrored);
      if (width * height === 1 && plan.objects.some(o => o.asset === asset.id &&
        o.mirrored === mirrored && (mirrored ? o.u === u : o.v === v) &&
        o.u >= block.left && o.u < block.right && o.v >= block.top && o.v < block.bottom)) return false;
      return width <= parcel.width && height <= parcel.height;
    }).map(asset => ({
      asset,
      score: (outerFront || gardenFront ? Math.min(120, Math.max(0, (asset.ground_in_cutout?.[1] ?? asset.size[1]) - 128) * 2) : 0) +
        (history.slice(-2).includes(asset.id) ? 10000 : 0) +
        history.filter(id => id === asset.id).length * 100 +
        (useCount(asset.id) === 0 ? -1000 : 0) +
        // A silhouette preference must not overpower reuse forever (the
        // same yellow low-roof block previously won almost every outer plot).
        (residentialUse.get(asset.id) ?? 0) * 60 +
        (parcel.width * parcel.height - buildingFootprint(asset, mirrored).reduce((a, b) => a * b)) * 50 + random(),
    })).sort((a, b) => a.score - b.score);
    for (const { asset } of ranked) {
      if (!place(asset, u, v, 'residential', mirrored, true, true, parcel)) continue;
      history.push(asset.id);
      streetFamilies.set(street, history);
      residentialUse.set(asset.id, (residentialUse.get(asset.id) ?? 0) + 1);
      // A narrow one-cell facade must not leave a broad two-cell frontage
      // looking like an isolated tower in a parking lot. Pair it with another
      // native small facade along the SAME frontage, preserving the shared lane.
      const [w,h] = buildingFootprint(asset, mirrored);
      if (w === 1 && h === 1) {
        const x = u + (mirrored ? 0 : 1), y = v + (mirrored ? 1 : 0);
        for (const companion of leastUsed(candidates).filter(a => a.id !== asset.id && buildingFootprint(a,mirrored).every(n => n === 1))) {
          if (x >= u+parcel.width || y >= v+parcel.height) break;
          if (!place(companion,x,y,'residential',mirrored,true,true,parcel)) continue;
          history.push(companion.id);
          residentialUse.set(companion.id,(residentialUse.get(companion.id) ?? 0)+1);
          break;
        }
      }
      return true;
    }
    return false;
  }
  const globalRandom = random;
  for (const [blockIndex, block] of plan.blocks.entries()) {
    const { left, right, top, bottom, district } = block;
    placementBank = top < plan.river ? 0 : 1;
    // Keep paired land use/access, but do not replay the same facade order
    // on the opposite bank. Source choice is independent of street planning.
    random = randomSource((seed ^ Math.imul(left, 73856093) ^ Math.imul(Math.min(top, size - bottom + 1), 19349663) ^ (placementBank ? 0x5bd1e995 : 0)) >>> 0);
    if (block.form === 'open-land' || block.form === 'civic-square') continue;
    const pool = pools[district];
    if (district === 'residential') {
      for (const parcel of plan.parcels.filter(p => p.blockIndex === blockIndex)) placeFrontage(parcel);
      continue;
    }
    if (district === 'village') continue; // rural compounds follow all urban packing
    // Give both banks the same industrial-family placement opportunity.
    // The coarse three-cell fill grid can miss valid two-cell slots beside the
    // refinery/pumpjack, so coverage allocation examines every perimeter cell.
    for (const asset of leastUsed(pool).filter(a => !buildingBankUse.has(`${top < plan.river ? 0 : 1}:${a.id}`))) {
      const plots: { u: number; v: number; mirrored: boolean; score: number }[] = [];
      for (const mirrored of [false, true]) {
        const [width, height] = buildingFootprint(asset, mirrored);
        for (let u = left; u <= right - width; u++) for (let v = top; v <= bottom - height; v++) {
          // Outward-facing loading doors do not cut access paths through the
          // next shed's plot. Inner compounds are a last resort for unique art,
          // never filler; place() still protects all connected entrances.
          const outward = mirrored ? u + width === right : v + height === bottom;
          const inward = mirrored ? u === left : v === top;
          plots.push({ u, v, mirrored, score: outward ? 0 : inward ? 1 : 2 });
        }
      }
      plots.sort((a, b) => a.score - b.score || b.u + b.v - a.u - a.v);
      for (const plot of plots)
        if (place(asset, plot.u, plot.v, district, plot.mirrored, true)) break;
    }
    // Industrial perimeter sheds enclose a working yard rather than a housing court.
    for (let u = left; u < right - 1; u += 3) for (let v = top; v < bottom - 1; v += 3) {
      if (u > left + 2 && u < right - 3 && v > top + 2 && v < bottom - 3) continue;
      if (random() < .08) continue;
      const mirrored = random() < .5;
      for (const asset of leastUsed(pool)) {
        const [width, height] = buildingFootprint(asset, mirrored);
        if (u + width <= right && v + height <= bottom && place(asset, u, v, district, mirrored, true)) break;
      }
    }
  }
  random = globalRandom;
  placementBank = undefined;
  // Institutions belong to their own campus parcels, never apartment frontages.
  for (const z of plan.subBlocks.filter(z => z.use === 'civic')) {
    if (plan.objects.some(o => o.entrance && o.u >= z.left && o.u < z.right && o.v >= z.top && o.v < z.bottom)) continue;
    let installed = false;
    for (const asset of leastUsed(landmarks.filter(a => (buildingUse.get(a.id)??0) < (/government|columned/.test(a.id)?1:2)))) {
      for (let u = z.left; u < z.right && !installed; u++) for (let v = z.top; v < z.bottom && !installed; v++)
        installed = place(asset, u, v, 'residential', false, true);
      if (installed) break;
    }
  }
  // Larger university/administration sites can have a second related wing
  // around the same forecourt. Do not turn service stations into civic showrooms.
  for (const z of plan.subBlocks.filter(z => z.use === 'civic' && (z.right - z.left) * (z.bottom - z.top) >= 30)) {
    const campus = plan.objects.filter(o => o.entrance && o.u >= z.left && o.u < z.right && o.v >= z.top && o.v < z.bottom);
    if (campus.length !== 1 || campus[0].civicRole || !/university/.test(campus[0].asset)) continue;
    const family = landmarks.filter(a => /university/.test(campus[0].asset) ? /university/.test(a.id) : /administration|government|columned/.test(a.id));
    let installed = false;
    for (const asset of leastUsed(family.filter(a => (buildingUse.get(a.id)??0)<2))) {
      for (let v = z.bottom - 2; v >= z.top && !installed; v--) for (let u = z.right - 2; u >= z.left && !installed; u--)
        if (Math.abs(u - campus[0].u) + Math.abs(v - campus[0].v) >= 5) installed = place(asset, u, v, 'residential', false, true);
      if (installed) break;
    }
  }
  // Additional rural parcels beyond the two approach roads. Append only after
  // urban packing: do not reclassify city blocks or perturb their seeded choices.
  // These strips use real approach-road frontage and the usual reservation checks.
  for (let i=0;i<plan.columns.length-1;i++) {
    const left=plan.columns[i]+1, right=plan.columns[i+1];
    if(left<12 || right>size-12 || right-left<6) continue;
    for(const [top,bottom] of [[0,6],[size-6,size]])
      plan.blocks.push({left,right,top,bottom,district:'village',form:'village-lanes'});
  }
  // A homestead is a house and outbuilding facing a shared snow court, with
  // ONE approach to the road. Do not join separate farms into a frontage ladder.
  // Bounded, independently seeded trials preserve the accepted urban packing.
  for (const [blockIndex,b] of plan.blocks.entries()) {
    if (b.district !== 'village' || b.form === 'open-land' || b.right-b.left < 6 || b.bottom-b.top < 5) continue;
    random = randomSource((seed ^ Math.imul(blockIndex+1, 0x45d9f3b) ^ 0x7f4a7c15) >>> 0);
    placementBank = b.top < plan.river ? 0 : 1;
    const target = b.right-b.left >= 12 && random() < .55 ? 2 : 1;
    let placed = 0;
    for (let trial=0; trial<48 && placed<target; trial++) {
      const u=b.left+3+Math.floor(random()*(b.right-b.left-4));
      const v=b.top+3+Math.floor(random()*(b.bottom-b.top-4));
      if (plan.ruralCompounds.some(c => Math.abs(c.court[0]-u)+Math.abs(c.court[1]-v)<7)) continue;
      // Preserve successful original-side groups. If those approaches fail,
      // use the other two real street edges (left/top lie one cell outside).
      const negative = trial>=24;
      const alongU = random()<.5, jog=negative ? 1 : Math.floor(random()*3)-1;
      const end: [number,number] = alongU ? [negative?b.left-1:b.right,v+jog] : [u+jog,negative?b.top-1:b.bottom];
      if (!roadAt(plan,...end)) continue;
      // Artwork has only +u/+v facades. On the opposite side, use a side court
      // with the approach in front, not fictitious rear doors or rotated sprites.
      const homeWest=negative ? !alongU : random()<.5, parallel=negative || random()<.4;
      const shedWest=parallel ? homeWest : !homeWest;
      const homeGap=random()<.75 ? 0 : 1, homeShift=parallel ? -1 : 0;
      const shedGap=parallel ? 1 : 0, shedShift=parallel ? 1 : (random()<.65 ? 0 : 1);
      const door=(west:boolean,gap:number,shift:number): [number,number] => west ? [u-gap,v+shift] : [u+shift,v-gap];
      const homeDoor=door(homeWest,homeGap,homeShift), shedDoor=door(shedWest,shedGap,shedShift);
      const route: [number,number][] = [];
      const segment=(a:[number,number],z:[number,number]) => {
        for(let x=Math.min(a[0],z[0]);x<=Math.max(a[0],z[0]);x++)
          for(let y=Math.min(a[1],z[1]);y<=Math.max(a[1],z[1]);y++) route.push([x,y]);
      };
      for(const [d,west] of [[homeDoor,homeWest],[shedDoor,shedWest]] as [[number,number],boolean][]) {
        const elbow: [number,number]=west ? [u,d[1]] : [d[0],v];
        segment(d,elbow); segment(elbow,[u,v]);
      }
      const step=negative?-1:1;
      const bend: [number,number]=alongU ? [u+step,v] : [u,v+step];
      const bend2: [number,number]=alongU ? [u+step,v+jog] : [u+jog,v+step];
      segment([u,v],bend); segment(bend,bend2); segment(bend2,end);
      if (route.some(([x,y]) => x<b.left-1 || y<b.top-1 || x>b.right || y>b.bottom ||
        occupied.has(key(x,y)) || reserved.has(key(x,y)) || emergencyClearance.has(key(x,y)) || waterAt(plan,x,y))) continue;
      const added = route.filter(([x,y]) => !entrances.has(key(x,y)));
      added.forEach(([x,y]) => entrances.add(key(x,y)));
      const members: number[] = [];
      for (const house of leastUsed(ruralHomes)) {
        const mirror=house.frontage==='u' ? !homeWest : homeWest, [w,h]=buildingFootprint(house,mirror);
        const x=homeWest ? homeDoor[0]-w : homeDoor[0]-Math.floor(w/2);
        const y=homeWest ? homeDoor[1]-Math.floor(h/2) : homeDoor[1]-h;
        if(x<b.left || y<b.top || x+w>b.right || y+h>b.bottom) continue;
        if(place(house,x,y,'village',mirror,true)) { members.push(plan.objects.length-1); break; }
      }
      if (!members.length) { added.forEach(([x,y]) => entrances.delete(key(x,y))); continue; }
      for(const shed of leastUsed(ruralSheds)) {
        const mirror=shed.frontage==='u' ? !shedWest : shedWest, [w,h]=buildingFootprint(shed,mirror);
        const x=shedWest ? shedDoor[0]-w : shedDoor[0]-Math.floor(w/2);
        const y=shedWest ? shedDoor[1]-Math.floor(h/2) : shedDoor[1]-h;
        if(x<b.left || y<b.top || x+w>b.right || y+h>b.bottom) continue;
        if(place(shed,x,y,'village',mirror,true)) { members.push(plan.objects.length-1); break; }
      }
      if(members.length<2) {
        // A failed outbuilding is not permission to fall back to isolated rows.
        const home=plan.objects.pop()!;
        for(const [x,y] of cells(home)) occupied.delete(key(x,y));
        buildingUse.set(home.asset,buildingUse.get(home.asset)!-1);
        const bankKey=`${placementBank}:${home.asset}`, remaining=bankCounts.get(bankKey)!-1;
        bankCounts.set(bankKey,remaining);
        if(!remaining) buildingBankUse.delete(bankKey);
        added.forEach(([x,y])=>entrances.delete(key(x,y)));
        continue;
      }
      // One useful yard object, offset from the facades: the old two-object
      // central slot put tall greenhouses directly in front of barns.
      if(ruralDetails.length) {
        const detail=ruralDetails[(blockIndex+seed)%ruralDetails.length];
        const sites: [number,number][] = [[u+2,v],[u,v+2],[u+3,v-1],[u-1,v+3],[u+2,v-2],[u-2,v+2],[u-1,v-1]];
        for(const [x,y] of sites) {
          if(x>=b.right || y>=b.bottom || x<b.left || y<b.top) continue;
          const access=route.find(([a,z])=>Math.abs(a-x)+Math.abs(z-y)===1);
          if(!access || members.some(i => {
            const o=plan.objects[i];
            // Avoid a front/back projected stack even for logically disjoint lots.
            return detail.id!=='wooden-roofed-well' && Math.abs((x-y)-(o.u-o.v))<2;
          })) continue;
          if(place(detail,x,y,'village',false,false)) {
            const index=plan.objects.length-1;
            plan.objects[index].access=access; members.push(index); break;
          }
        }
      }
      plan.ruralCompounds.push({blockIndex,court:[u,v],members,approach:end}); placed++;
    }
  }
  random=globalRandom; placementBank=undefined;
  // Unassigned institutional land becomes a garden rather than a vacant
  // paved monument slot. Existing services and economic buildings stay put.
  for (const z of plan.subBlocks.filter(z => z.use === 'civic'))
    if (!plan.objects.some(o => o.entrance && o.u>=z.left && o.u<z.right && o.v>=z.top && o.v<z.bottom)) {
      z.use='park'; plan.gardens.push([z.left,z.top,z.right,z.bottom]);
    }
  // Landscape features occupy assigned park/campus areas, not arbitrary holes.
  // Sites share a narrow, connected alley network, not a halo of empty paving
  // around every object. Formal reserved squares may receive landscape sites;
  // actual door routes, emergency aprons, streets and starts remain protected.
  const courtAssets = catalog.filter(a => ['courtyard', 'courtyard-detail'].includes(a.category) && a.id !== 'urban-court-service-yard-wall');
  const courtUse = new Map<string, number>();
  const courtUnavailable = new Set([...occupied, ...entrances, ...emergencyClearance]);
  for (const [x, y] of plan.resources) courtUnavailable.add(key(x, y));
  for (const [su, sv] of plan.starts) for (let x = su - 4; x <= su + 4; x++) for (let y = sv - 4; y <= sv + 4; y++) courtUnavailable.add(key(x, y));
  function courtFits(u: number, v: number, width: number, height: number) {
    // No temporary footprint arrays/closures for rejected candidates. This is
    // hot in the bounded embedded interpreter on 16-player cities.
    for (let x = u; x < u + width; x++) for (let y = v; y < v + height; y++)
      if (courtUnavailable.has(key(x, y)) || roadAt(plan, x, y) || waterAt(plan, x, y)) return false;
    return true;
  }
  // Reuse connected house lanes rather than carving a parallel route from
  // every new site all the way to a street.
  const laneNetwork = new Set<string>();
  const laneQueue: [number, number][] = [];
  for (const cell of entrances) {
    const [x, y] = cell.split(',').map(Number);
    if (roadAt(plan, x, y)) { laneNetwork.add(cell); laneQueue.push([x, y]); }
  }
  for (let i = 0; i < laneQueue.length; i++) {
    const [x, y] = laneQueue[i];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const k = key(nx, ny);
      if (entrances.has(k) && !laneNetwork.has(k)) { laneNetwork.add(k); laneQueue.push([nx, ny]); }
    }
  }
  function courtRoute(site: CityObject, maxSearch=256): [number, number][] | undefined {
    const start: [number, number] = site.mirrored ? [site.u + site.width, site.v + Math.floor(site.height / 2)] :
      [site.u + Math.floor(site.width / 2), site.v + site.height];
    if (!within(...start) || occupied.has(key(...start)) || waterAt(plan, ...start)) return;
    const index = (x: number, y: number) => x * size + y;
    const first = index(...start), queue = [first], parent = new Map<number, number>([[first, -1]]);
    for (let i = 0; i < queue.length && i < maxSearch; i++) {
      const cell = queue[i], x = Math.floor(cell / size), y = cell % size;
      if (laneNetwork.has(key(x, y)) || roadAt(plan, x, y)) {
        const path: [number, number][] = [];
        for (let at = cell; at !== -1; at = parent.get(at)!) path.push([Math.floor(at / size), at % size]);
        return path;
      }
      for (const next of [cell + size, cell - size, cell + 1, cell - 1]) {
        const nx = Math.floor(next / size), ny = next % size;
        if (!within(nx, ny) || Math.abs(nx - x) + Math.abs(ny - y) !== 1 || parent.has(next) ||
          (nx >= site.u && nx < site.u + site.width && ny >= site.v && ny < site.v + site.height) ||
          occupied.has(key(nx, ny)) || waterAt(plan, nx, ny)) continue;
        parent.set(next, cell); queue.push(next);
      }
    }
  }
  const gatheringPoints = new Set<string>();
  const publicSquareAprons: [number,number,number,number][] = [];
  // Destination-based park routes, not a repeated geometric template.
  for (const z of plan.subBlocks.filter(z => z.use === 'park')) {
    const width = z.right-z.left, height = z.bottom-z.top;
    const horizontal = width > height || (width === height && ((seed+z.blockIndex)&1) === 0);
    const targets: [number,number][] = [[Math.floor((z.left+z.right)/2),Math.floor((z.top+z.bottom)/2)]];
    if (publicSpaceRole(plan, z) === 'garden' && Math.max(width,height) >= 9) {
      targets[0] = horizontal ? [z.left+Math.floor(width/3),targets[0][1]] : [targets[0][0],z.top+Math.floor(height/3)];
      targets.push(horizontal ? [z.right-1-Math.floor(width/3),targets[0][1]] : [targets[0][0],z.bottom-1-Math.floor(height/3)]);
    }
    // Each route ends at a gathering pocket and joins an existing route. No
    // automatic cross, edge-to-edge axis, or ornamental square loop.
    for (const [u,v] of targets) {
      gatheringPoints.add(key(u,v));
      const path = courtRoute({ asset: '', u, v, width: 0, height: 0, mirrored: false, district: 'residential' });
      if (!path) throw new Error(`Park has no connected approach: ${z.blockIndex}`);
      for (const [x,y] of path) {
        entrances.add(key(x,y)); courtUnavailable.add(key(x,y)); laneNetwork.add(key(x,y));
      }
    }
  }
  for (const zone of plan.subBlocks.filter(z => z.use !== 'housing')) {
    const { blockIndex, left, right, top, bottom } = zone;
    const block = plan.blocks[blockIndex];
    const emergencyCampus = plan.services.some(s => {
      const o = plan.objects[s.objectIndex];
      return o.u >= left && o.u < right && o.v >= top && o.v < bottom;
    });
    const role = publicSpaceRole(plan, zone);
    const pool = courtAssets.filter(a => zone.use === 'park' ?
      (role === 'play' ? /playground|playcorner/.test(a.id) : role === 'garden' ? /picnic/.test(a.id) : /fountain|monument/.test(a.id)) :
      zone.use === 'industry' ? /parking|service/.test(a.id) :
      !emergencyCampus && /parking|fountain|monument/.test(a.id));
    const sites: [number, number][] = [];
    for (let u = left; u < right; u++) for (let v = top; v < bottom; v++) sites.push([u, v]);
    // Start near the middle, then fill usable bays without a repetitive scan-line
    // bias. Seeded ties retain exact native/TypeScript planner parity.
    const destinations: [number,number][] = zone.use === 'civic' ? plan.objects.filter(o => o.entrance && o.u>=left && o.u<right && o.v>=top && o.v<bottom).map(o => o.entrance!) :
      [...gatheringPoints].map(s => s.split(',').map(Number) as [number,number]).filter(([u,v]) => u>=left && u<right && v>=top && v<bottom);
    const rankedSites = sites.map(point => ({ point, distance: destinations.length ? Math.min(...destinations.map(([u,v]) => Math.abs(point[0]-u)+Math.abs(point[1]-v))) :
      Math.abs(point[0] - (left + right - 2) / 2) + Math.abs(point[1] - (top + bottom - 2) / 2), tie: random() }))
      .sort((a, b) => a.distance - b.distance || a.tie - b.tie);
    const localUse = new Map<string, number>();
    // Individual devices no longer carry a whole fenced terrain scene. Group
    // a few different devices in larger play parcels, retaining real access.
    const siteLimit = zone.use === 'park' && role === 'play' ? Math.max(1, Math.min(3, Math.floor((right-left)*(bottom-top)/8))) : 1;
    let installed = 0;
    for (const { point: [u, v] } of rankedSites) {
      if (installed >= siteLimit) break;
      if (courtUnavailable.has(key(u, v))) continue;
      // One playground/monument per block is a place, not an asset showroom.
      // Additional pockets may repeat planting or small parks, with open lanes.
      const ranked = pool.filter(a => (!a.maxPerMap || (courtUse.get(a.id) ?? 0) < a.maxPerMap) &&
        (!(zone.use === 'park' || /playground|monument-square/.test(a.id)) || !localUse.has(a.id)))
        .map(asset => ({ asset, score: (localUse.get(asset.id) ?? 0) * 100 + (courtUse.get(asset.id) ?? 0) - ((asset.site_size?.[0] ?? 2) * (asset.site_size?.[1] ?? 2)) * 2 + random() }))
        .sort((a, b) => a.score - b.score);
      for (const { asset } of ranked) {
        const firstMirror = ((seed + blockIndex) & 1) === 1;
        let placed = false;
        for (const mirrored of [firstMirror, !firstMirror]) {
          const [w, h] = asset.site_size ?? [2, 2];
          const width = mirrored ? h : w, height = mirrored ? w : h;
          if (u + width > right || v + height > bottom) continue;
          if (!courtFits(u, v, width, height)) continue;
          const site: CityObject = { asset: asset.id, u, v, width, height, mirrored, district: block.district };
          const access = courtRoute(site);
          if (!access) continue;
          site.access = access[access.length - 1];
          if (zone.use === 'park' && role === 'square')
            publicSquareAprons.push([Math.max(left,u-1),Math.max(top,v-1),Math.min(right,u+width+1),Math.min(bottom,v+height+1)]);
          plan.objects.push(site);
          for (const [x, y] of cells(site)) { occupied.add(key(x, y)); courtUnavailable.add(key(x, y)); }
          for (const [x, y] of access) { entrances.add(key(x, y)); courtUnavailable.add(key(x, y)); laneNetwork.add(key(x, y)); }
          courtUse.set(asset.id, (courtUse.get(asset.id) ?? 0) + 1);
          localUse.set(asset.id, (localUse.get(asset.id) ?? 0) + 1);
          placed = true; installed++; break;
        }
        if (placed) break;
      }
    }
  }
  // Unoccupied park cells intentionally stay open ground. Do not fill them
  // with fenced miniature sites or extend every lane into a blanket plaza.
  // A campus has one coherent paved forecourt, not unrelated asphalt islands.
  for (const z of plan.subBlocks.filter(z => z.use === 'civic')) {
    // Clear a forecourt in front of the actual entrance, not the entire campus.
    for (const o of plan.objects.filter(o => o.entrance && o.u >= z.left && o.u < z.right && o.v >= z.top && o.v < z.bottom)) {
      const [u,v] = o.entrance!;
      const apron: [number,number,number,number] = u >= o.u+o.width ?
        [u,o.v,Math.min(z.right,u+2),Math.min(z.bottom,o.v+o.height)] :
        [o.u,v,Math.min(z.right,o.u+o.width),Math.min(z.bottom,v+2)];
      if (apron[0]<apron[2] && apron[1]<apron[3]) plan.civicAprons.push(apron);
    }
  }
  // Furnish shared spaces deliberately, instead of scattering every bench and
  // lamp at random. They retain native art and stay clear of the access lanes.
  const bench = catalog.find(a => a.id === 'urban-bench');
  const lamp = catalog.find(a => a.id === 'urban-streetlamp');
  for (const [left, top, right, bottom] of plan.civicAprons) {
    if (bench) for (let u = left; u < right; u += 2) place(bench, u, bottom - 1, 'residential', false, false);
    if (lamp) for (const [u, v] of [[left, top], [right - 1, bottom - 1]]) place(lamp, u, v, 'residential', false, false);
  }
  // Small squares have one paved focal pocket, not a fully paved park rectangle.
  // Park seating below handles these pockets; do not duplicate campus furniture.
  plan.civicAprons.push(...publicSquareAprons);
  for (const z of plan.subBlocks.filter(z => z.use === 'park')) {
    // Independent furniture shares native terrain; never import a park's baked
    // ground diamond. Benches face a real path, bins stay beside the seating,
    // and tree trunks occupy only their own cell rather than a fenced 2x2 scene.
    const positions: [number, number][] = [];
    for (let u = z.left; u < z.right; u++) for (let v = z.top; v < z.bottom; v++) positions.push([u, v]);
    const role = publicSpaceRole(plan, z);
    const focal = plan.objects.find(o => o.access && o.u>=z.left && o.u<z.right && o.v>=z.top && o.v<z.bottom);
    const centreU = focal ? focal.u : (z.left+z.right-1)/2;
    const centreV = focal ? focal.v : (z.top+z.bottom-1)/2;
    positions.sort((a, b) => Math.abs(a[0]-centreU)+Math.abs(a[1]-centreV) - Math.abs(b[0]-centreU)-Math.abs(b[1]-centreV));
    const seat = catalog.find(a => a.id === 'urban-park-bench');
    const bin = catalog.find(a => a.id === 'urban-park-bin');
    const seating: [number, number][] = [];
    const seatCount = role === 'play' || focal?.asset === 'urban-court-picnic-table' ? 1 :
      Math.max(1, Math.min(3, Math.floor((z.right-z.left)*(z.bottom-z.top)/12)));
    if (seat) for (const [u, v] of positions) {
      if (seating.length >= seatCount) break;
      if (seating.some(([x,y]) => Math.abs(x-u)+Math.abs(y-v) < 3)) continue;
      const east = laneNetwork.has(key(u + 1, v)), south = laneNetwork.has(key(u, v + 1));
      if ((east || south) && place(seat, u, v, 'residential', !east, false)) seating.push([u, v]);
    }
    if (bin) for (const [x,y] of seating) for (const [u, v] of positions)
      if (Math.abs(u-x) + Math.abs(v-y) === 1 && place(bin, u, v, 'residential', false, false)) break;
    const trees = ['urban-park-tree-a', 'urban-park-tree-b'].map(id => catalog.find(a => a.id === id)).filter((a): a is CityAsset => !!a);
    const treeCount = role === 'square' ? 2 : role === 'play' ? 3 :
      Math.max(2, Math.min(8, Math.floor((z.right-z.left)*(z.bottom-z.top)/5)));
    let planted = 0;
    // Plant the borders behind seating, not the centre of the gathering area.
    const groveU = (seed+z.blockIndex)&1 ? z.left : z.right-1;
    const groveV = (seed+z.blockIndex)&2 ? z.top : z.bottom-1;
    const borderPositions = [...positions].sort((a, b) =>
      Math.min(a[0]-z.left,z.right-1-a[0],a[1]-z.top,z.bottom-1-a[1])*10 -
      Math.min(b[0]-z.left,z.right-1-b[0],b[1]-z.top,z.bottom-1-b[1])*10 +
      (role === 'garden' ? Math.abs(a[0]-groveU)+Math.abs(a[1]-groveV)-Math.abs(b[0]-groveU)-Math.abs(b[1]-groveV) : 0));
    for (const [u, v] of borderPositions) {
      if (planted >= treeCount || !trees.length) break;
      if (plan.civicAprons.some(([l,t,r,b]) => u>=l && u<r && v>=t && v<b)) continue;
      if (seating.some(([x,y]) => Math.abs(u-x) + Math.abs(v-y) < 2)) continue;
      if (place(trees[(seed + z.blockIndex + planted) % trees.length], u, v, 'residential', false, false)) planted++;
    }
    if (lamp) place(lamp, z.right - 1, Math.floor((z.top + z.bottom - 1) / 2) - 1, 'residential', false, false);
  }
  // Housing interiors were previously skipped by all public-space furnishing.
  // Give usable shared space one connected destination, not scattered props or
  // another baked park slab. Run AFTER packing: no accepted building is displaced.
  plan.residentialCourts=[];
  const courtSeat=catalog.find(a=>a.id==='urban-park-bench');
  const courtBin=catalog.find(a=>a.id==='urban-park-bin');
  const courtTree=catalog.find(a=>a.id==='urban-park-tree-b');
  const housingBuildings=plan.objects.filter(o=>o.entrance && o.district==='residential');
  const picnic=catalog.find(a=>a.id==='urban-court-picnic-table');
  let picnicCount=plan.objects.filter(o=>o.asset==='urban-court-picnic-table').length;
  for(const z of plan.subBlocks.filter(z=>z.use==='housing')) {
    const houses=housingBuildings.filter(o=>
      o.u>=z.left && o.u<z.right && o.v>=z.top && o.v<z.bottom);
    if(!houses.length || (z.right-z.left)*(z.bottom-z.top)<12) continue;
    const inside=(x:number,y:number)=>x>=z.left && x<z.right && y>=z.top && y<z.bottom;
    // Cache eligibility once per cell. Repeated string keys/closures in the
    // candidate neighbourhood scans otherwise exhaust the native Jint budget.
    const freeCells=new Set<number>(), furnishingCells=new Set<number>();
    for(let x=z.left;x<z.right;x++) for(let y=z.top;y<z.bottom;y++) {
      const k=key(x,y);
      if(occupied.has(k) || reserved.has(k) || emergencyClearance.has(k) || roadAt(plan,x,y) || waterAt(plan,x,y)) continue;
      freeCells.add(x*size+y); if(!entrances.has(k)) furnishingCells.add(x*size+y);
    }
    const free=(x:number,y:number)=>inside(x,y) && freeCells.has(x*size+y);
    const kind=(['seating','play','garden'] as const)[((seed ^ Math.imul(z.blockIndex+1,0x45d9f3b) ^ Math.imul(z.left+z.top*size,0x119de1f3))>>>0)%3];
    const focalAsset=kind==='garden' && picnic && picnicCount<(picnic.maxPerMap??4) ? picnic :
      kind==='play' ? catalog.find(a=>a.id==='urban-court-small-playcorner-sandpit') : courtSeat;
    if(!focalAsset) continue;
    const candidates:{u:number;v:number;score:number}[]=[];
    for(let u=z.left+1;u<z.right-1;u++) for(let v=z.top+1;v<z.bottom-1;v++) {
      if(!free(u,v)) continue;
      let nearby=false;
      for(const c of plan.residentialCourts) if(Math.abs(c.anchor[0]-u)+Math.abs(c.anchor[1]-v)<5) { nearby=true;break; }
      if(nearby) continue;
      let room=0;
      for(let x=u-1;x<=u+1;x++) for(let y=v-1;y<=v+1;y++) if(inside(x,y) && furnishingCells.has(x*size+y)) room++;
      if(room<5) continue;
      let doorDistance=Infinity;
      for(const o of houses) doorDistance=Math.min(doorDistance,Math.abs(o.entrance![0]-u)+Math.abs(o.entrance![1]-v));
      candidates.push({u,v,score:room*8-doorDistance*2-Math.abs(u-(z.left+z.right)/2)-Math.abs(v-(z.top+z.bottom)/2)});
    }
    candidates.sort((a,b)=>b.score-a.score || a.u-b.u || a.v-b.v);
    for(const {u,v} of candidates.slice(0,8)) {
      if(!furnishingCells.has((u-1)*size+v) && !furnishingCells.has(u*size+v-1)) continue;
      // A housing pocket reuses a nearby lane; do not perform a full 256-node
      // public-park search repeatedly on cramped residential candidates.
      const route=courtRoute({asset:'',u,v,width:0,height:0,mirrored:false,district:'residential'},32);
      if(!route || route.length>8 || route.some(([x,y])=>!inside(x,y) && !laneNetwork.has(key(x,y)) && !roadAt(plan,x,y))) continue;
      const routeCells=new Set(route.map(([x,y])=>key(x,y)));
      const addedRoute=route.filter(([x,y])=>!entrances.has(key(x,y)));
      const objectStart=plan.objects.length;
      const members:number[]=[];
      // Only source-visible frontages: a seat/play device faces the shared path.
      for(const [x,y,mirror] of [[u-1,v,false],[u,v-1,true]] as [number,number,boolean][]) {
        if(!free(x,y) || routeCells.has(key(x,y))) continue;
        if(place(focalAsset,x,y,'residential',mirror,false)) {
          members.push(plan.objects.length-1); plan.objects[members[0]].access=[u,v]; break;
        }
      }
      if(!members.length) continue;
      for(const [x,y] of route) { entrances.add(key(x,y)); laneNetwork.add(key(x,y)); courtUnavailable.add(key(x,y)); }
      const positions:[number,number][]=[];
      for(let x=u-2;x<=u+2;x++) for(let y=v-2;y<=v+2;y++) if(free(x,y)) positions.push([x,y]);
      positions.sort((a,b)=>Math.abs(a[0]-u)+Math.abs(a[1]-v)-Math.abs(b[0]-u)-Math.abs(b[1]-v));
      let seatIndex=focalAsset===courtSeat?members[0]:-1;
      if(courtSeat && seatIndex<0) for(const [x,y] of positions) {
        const east=laneNetwork.has(key(x+1,y)), south=laneNetwork.has(key(x,y+1));
        if(!(east||south) || Math.abs(x-plan.objects[members[0]].u)+Math.abs(y-plan.objects[members[0]].v)<2) continue;
        if(place(courtSeat,x,y,'residential',!east,false)) { seatIndex=plan.objects.length-1;members.push(seatIndex);break; }
      }
      if(courtBin && seatIndex>=0) {
        const seat=plan.objects[seatIndex];
        for(const [x,y] of positions) if(Math.abs(x-seat.u)+Math.abs(y-seat.v)===1 && place(courtBin,x,y,'residential',false,false)) {
          members.push(plan.objects.length-1); break;
        }
      }
      if(kind==='play') {
        const beam=catalog.find(a=>a.id==='urban-court-small-playcorner-beam');
        if(beam) for(const [x,y] of positions) if((laneNetwork.has(key(x+1,y)) || laneNetwork.has(key(x,y+1))) &&
          place(beam,x,y,'residential',false,false)) { members.push(plan.objects.length-1);break; }
      }
      if(courtTree) {
        let planted=0;
        for(const [x,y] of positions) {
          if(planted>=2) break;
          if(Math.abs(x-u)+Math.abs(y-v)<3 || houses.some(o=>Math.abs(o.entrance![0]-x)+Math.abs(o.entrance![1]-y)<2)) continue;
          if(place(courtTree,x,y,'residential',false,false)) { members.push(plan.objects.length-1); planted++; }
        }
      }
      if(members.length<2) {
        // A lone relocated prop is not a shared court. Restore this failed trial.
        for(const i of members) for(const [x,y] of cells(plan.objects[i])) occupied.delete(key(x,y));
        plan.objects.length=objectStart;
        for(const [x,y] of addedRoute) { entrances.delete(key(x,y));laneNetwork.delete(key(x,y));courtUnavailable.delete(key(x,y)); }
        continue;
      }
      if(focalAsset===picnic) picnicCount++;
      plan.residentialCourts.push({blockIndex:z.blockIndex,zone:[z.left,z.top,z.right,z.bottom],kind,anchor:[u,v],members});
      break;
    }
  }
  // No buildings are added after this point. Scans for walls/hosts must not
  // revisit every bench/tree/detail through an interpreter callback.
  const builtObjects=plan.objects.filter(o=>o.entrance);
  const buildingAdjacent=new Uint8Array(size*size);
  for(const o of builtObjects)
    for(let u=Math.max(0,o.u-1);u<=Math.min(size-1,o.u+o.width);u++)
      for(let v=Math.max(0,o.v-1);v<=Math.min(size-1,o.v+o.height);v++) buildingAdjacent[u*size+v]=1;
  const parkCells=new Map<number,number>(), parkTreeBudgets:number[]=[];
  for(const z of plan.subBlocks) if(z.use==='park') {
    const index=parkTreeBudgets.length;let free=0;
    for(let u=z.left;u<z.right;u++) for(let v=z.top;v<z.bottom;v++) {
      parkCells.set(u*size+v,index);
      if(!occupied.has(key(u,v)) && !emergencyClearance.has(key(u,v))) free++;
    }
    parkTreeBudgets.push(Math.max(0,free-Math.min(z.right-z.left,z.bottom-z.top)));
  }
  // Existing native winter-tree art, planted in courts/gardens and rural groves.
  // Keep physical trunks and canopies away from streets, access paths and bases.
  function tree(u: number, v: number) {
    const park=within(u,v)?parkCells.get(u*size+v):undefined;
    if(park!==undefined && parkTreeBudgets[park]<=0) return;
    const inGarden = plan.gardens.some(([l, t, r, b]) => u >= l && u < r && v >= t && v < b);
    if (!within(u, v) || occupied.has(key(u, v)) || entrances.has(key(u, v)) || emergencyClearance.has(key(u, v)) ||
      plan.civicAprons.some(([l,t,r,b]) => u>=l && u<r && v>=t && v<b) ||
      (reserved.has(key(u, v)) && !inGarden) || Math.abs(v - riverCenterAt(plan, u)) < 3 ||
      plan.starts.some(([x, y]) => Math.max(Math.abs(x - u), Math.abs(y - v)) < 6)) return;
    for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++)
      if (roadAt(plan, u + du, v + dv) || emergencyClearance.has(key(u + du, v + dv))) return;
    if(park!==undefined) parkTreeBudgets[park]--;
    occupied.add(key(u, v)); plan.trees.push({ u, v, variant: ((Math.imul(u + seed, 73856093) ^ Math.imul(v, 19349663)) >>> 7) % 2 });
  }
  for (const b of plan.blocks) {
    if (b.form === 'open-land' && b.right - b.left >= 4 && b.bottom - b.top >= 4) {
      const centreU = b.left + (b.right - b.left) * (.3 + random() * .4);
      const centreV = b.top + (b.bottom - b.top) * (.3 + random() * .4);
      for (let i = 0; i < 24; i++) {
        const u = Math.round(centreU + (random() - random()) * (b.right - b.left) * .65);
        const v = Math.round(centreV + (random() - random()) * (b.bottom - b.top) * .65);
        if (u > b.left && u < b.right - 1 && v > b.top && v < b.bottom - 1) tree(u, v);
      }
    }
  }
  // Campus planting occupies quiet rear/side pockets, not the operational
  // apron. Leave a full cell around walls and all existing circulation.
  for (const z of plan.subBlocks.filter(z => z.use==='civic' && (z.right-z.left)*(z.bottom-z.top)>=16)) {
    let planted=0;
    for (let u=z.left+1;u<z.right-1 && planted<3;u++) for (let v=z.top+1;v<z.bottom-1 && planted<3;v++) {
      if ((u+v+seed)%3 || adjacentBuilding(u,v) || entrances.has(key(u,v))) continue;
      const before=plan.trees.length; tree(u,v);
      if (plan.trees.length>before) planted++;
    }
  }
  function adjacentBuilding(u:number,v:number): boolean {
    return within(u,v) ? buildingAdjacent[u*size+v]!==0 :
      builtObjects.some(o => u>=o.u-1 && u<=o.u+o.width && v>=o.v-1 && v<=o.v+o.height);
  }
  // Small shelter groves tie fringe houses into the winter landscape. Keep
  // them behind the plots; tree() protects entrances, roads and player land.
  for (const c of plan.ruralCompounds) {
    const groveRandom=randomSource((seed ^ Math.imul(c.court[0]+c.court[1]*size,0x27d4eb2d))>>>0);
    const count=3+Math.floor(groveRandom()*4);
    for(let i=0;i<count;i++) {
      // Irregular shelter groves fade outward, not three identical trees
      // repeated behind every member of a sparse frontage row.
      const u=c.court[0]-2-Math.floor(groveRandom()*4);
      const v=c.court[1]-2-Math.floor(groveRandom()*4);
      if (!urbanAt(plan,u,v) && !adjacentBuilding(u,v)) tree(u,v);
    }
  }
  for (const [l, t, r, b] of plan.gardens) {
    const target = Math.max(1, Math.ceil((r - l) * (b - t) / 6));
    let planted = 0;
    for (let u = l; u < r && planted < target; u++) for (let v = t; v < b && planted < target; v++) {
      if ((u + 2 * v + seed) % 3 !== 0 || plan.trees.some(p => Math.abs(p.u - u) + Math.abs(p.v - v) < 2)) continue;
      const before = plan.trees.length;
      tree(u, v);
      if (plan.trees.length > before) planted++;
    }
  }
  // Details use independent native actors, outside both road cells and reserved door cells.
  const details = catalog.filter(a => !a.ruralOnly && ['parked-vehicle', 'yard-prop', 'prop'].includes(a.category));
  if (details.length) for (let i = 0; i < size * 3; i++) {
    const u = 5 + Math.floor(random() * (size - 10));
    const v = 10 + Math.floor(random() * (size - 20));
    // A detail belongs to a real frontage/yard, not merely somewhere within
    // three cells of a building's top-left anchor in otherwise untouched snow.
    const host = builtObjects.find(o =>
      Math.max(o.u-u, 0, u-(o.u+o.width-1)) + Math.max(o.v-v, 0, v-(o.v+o.height-1)) === 1);
    if (!host || ![[u-1,v],[u+1,v],[u,v-1],[u,v+1]].some(([x,y]) => entrances.has(key(x,y)) || roadAt(plan,x,y))) continue;
    const district: District = u < 12 || u > size - 12 || v < 15 || v > size - 15 ? 'village' : 'residential';
    if (plan.subBlocks.some(z => (z.use === 'park' || z.use === 'civic') && u >= z.left && u < z.right && v >= z.top && v < z.bottom)) continue;
    const pool = details.filter(a => (!a.ruralOnly || host.district === 'village') &&
      (district === 'village' ? a.category === 'yard-prop' : a.category !== 'yard-prop'));
    if (pool.length) place(pick(pool), u, v, district, false, false);
  }
  // Cultural-neutral boats salvaged from the river sheets. They remain
  // non-blocking water decorations, well clear of every bridge approach.
  const boats = catalog.filter(a => a.category === 'river-prop');
  for (const [i, boat] of boats.entries()) {
    let u = Math.round(plan.riverReach[0] + (i + 1) * (plan.riverReach[1] - plan.riverReach[0]) / (boats.length + 1));
    while (u < plan.riverReach[1] - 2 && plan.crossings.some(c => Math.abs(c - u) <= 2)) u++;
    const v = plan.river + (i % 2 ? 1 : -1);
    if (waterAt(plan, u, v) && !plan.crossings.some(c => Math.abs(c - u) <= 2))
      plan.objects.push({ asset: boat.id, u, v, width: 1, height: 1, mirrored: false, district: 'industrial', waterDecoration: true });
  }
  // Remove redundant circulation only after every door, seating frontage and
  // play access is known. Connectivity is checked before removing a cycle node.
  const anchors = new Set([...gatheringPoints,...plan.objects.flatMap(o => o.entrance ? [key(...o.entrance)] : o.access ? [key(...o.access)] : [])]);
  for (const o of plan.objects.filter(o => o.asset === 'urban-park-bench')) anchors.add(key(o.u+(o.mirrored?0:1),o.v+(o.mirrored?1:0)));
  for (const o of plan.objects.filter(o => !o.entrance && !o.waterDecoration)) {
    const access = [[o.u-1,o.v],[o.u+1,o.v],[o.u,o.v-1],[o.u,o.v+1]].find(([u,v]) => entrances.has(key(u,v)));
    if (access) anchors.add(key(access[0],access[1]));
  }
  const ruralEditable=new Uint8Array(size*size);
  for(const b of plan.blocks) if(b.district==='village')
    for(let u=b.left;u<b.right;u++) for(let v=b.top;v<b.bottom;v++) ruralEditable[u*size+v]=1;
  const editable = (u:number,v:number) => zoneAt.get(u*size+v)?.use==='park' ||
    (within(u,v) && ruralEditable[u*size+v]!==0);
  const adjacent = (u:number,v:number): [number,number][] => [[u-1,v],[u+1,v],[u,v-1],[u,v+1]];
  const removableWalks = [...entrances].map(s => s.split(',').map(Number) as [number,number])
    .filter(([u,v]) => !anchors.has(key(u,v)) && !roadAt(plan,u,v) && editable(u,v));
  // Cache an integer graph once. Repeated coordinate arrays, string keys and
  // street scans in every BFS exceeded Jint's cumulative allocation budget.
  const node = (u:number,v:number) => u*size+v;
  const walkNodes = new Set([...entrances].map(s => { const [u,v]=s.split(',').map(Number); return node(u,v); }));
  const roadNodes = new Set<number>();
  for (const s of plan.streets) for (let along=s.start;along<=s.end;along++) {
    const u=s.axis==='u'?along:s.fixed, v=s.axis==='u'?s.fixed:along;
    if (within(u,v) && (!waterAt(plan,u,v) || plan.crossings.includes(u))) roadNodes.add(node(u,v));
  }
  const graph = new Map<number,number[]>();
  for (const n of new Set([...walkNodes,...roadNodes])) {
    const u=Math.floor(n/size),v=n%size;
    graph.set(n,adjacent(u,v).filter(([x,y]) => within(x,y)).map(([x,y])=>node(x,y)).filter(m=>walkNodes.has(m)||roadNodes.has(m)));
  }
  const active = (n:number) => walkNodes.has(n)||roadNodes.has(n);
  for (const [u,v] of removableWalks) {
    const removed=node(u,v), neighbors=(graph.get(removed)??[]).filter(active);
    if (neighbors.length<2) continue;
    const seen=new Set<number>([removed,neighbors[0]]), queue=[neighbors[0]];
    // Only prune local redundancies, not useful through-paths whose alternate
    // route would be a detour around the entire neighbourhood.
    let connected=false;
    for (let i=0;i<queue.length && i<64;i++) {
      const links=graph.get(queue[i]);
      if(links) for(let j=0;j<links.length;j++) {
        const next=links[j];
        if(!seen.has(next) && active(next)) { seen.add(next);queue.push(next); }
      }
      // Do not allocate an every() closure on each BFS step in Jint.
      connected=true;
      for(let j=0;j<neighbors.length;j++) if(!seen.has(neighbors[j])) { connected=false;break; }
      if(connected) break;
    }
    if (connected) { walkNodes.delete(removed); entrances.delete(key(u,v)); }
  }
  // Trim unneeded stubs left by cycle removal; keep all real destinations.
  for (let pass=0;pass<8;pass++) {
    let changed=false;
    for (const [u,v] of removableWalks) {
      const n=node(u,v);
      if (walkNodes.has(n) && (graph.get(n)??[]).filter(active).length<=1) { walkNodes.delete(n); entrances.delete(key(u,v)); changed=true; }
    }
    if (!changed) break;
  }
  // Retain explicit painted-network roots where pruning reused an actual
  // street cell that had not previously been listed as a walkway endpoint.
  for (const n of walkNodes) for (const next of graph.get(n)??[])
    if (roadNodes.has(next)) entrances.add(key(Math.floor(next/size),next%size));
  plan.walkways = [...entrances].map(value => value.split(',').map(Number) as [number, number]);
  // Render-only worn earth and fading snow tracks. No new blocked cells,
  // buildings, roads or player-land occupation; the real access graph stays intact.
  plan.ruralDirtPatches=[]; plan.ruralTracks=[];
  const safeGround=(x:number,y:number) => within(x,y) && !waterAt(plan,x,y) &&
    !reserved.has(key(x,y)) && !urbanAt(plan,x,y) && !roadAt(plan,x,y);
  // Overlapping soil lobes repeatedly ask about the same immutable cells.
  // Memoize the exact protection predicate instead of rescanning every block and
  // start through Jint callbacks for each radius attempt.
  const earthExclusions=new Map<string,boolean>();
  const forbiddenEarth=(x:number,y:number)=>{
    const k=key(x,y), known=earthExclusions.get(k);
    if(known!==undefined) return known;
    const blocked=reserved.has(k) || waterAt(plan,x,y) || urbanAt(plan,x,y) || roadAt(plan,x,y) ||
      plan.starts.some(([sx,sy])=>Math.abs(sx-x)<=5 && Math.abs(sy-y)<=5);
    earthExclusions.set(k,blocked);return blocked;
  };
  for(const c of plan.ruralCompounds ?? []) {
    const [u,v]=c.court;
    const ru=2.1+((seed+c.blockIndex)%4)*.15, rv=1.65+((seed+c.blockIndex*3)%3)*.16;
    // Join the working court to the actual buildings, not two identical stamps
    // floating in front. Shrink individual lobes near protected land rather than
    // clipping a large earth surface to a straight reservation/city boundary.
    const lobes:number[][]=[[u-.2,v-.25,ru,rv]];
    for(const i of c.members) {
      const o=plan.objects[i];
      if(o.entrance) lobes.push([o.u+o.width/2,o.v+o.height/2,1.15+o.width*.25,1.05+o.height*.25]);
    }
    for(const lobe of lobes) for(let scale=1;scale>=.5;scale*=.8) {
      const [x0,y0,rx,ry]=lobe, a=rx*scale,b=ry*scale;
      let clear=true;
      for(let x=Math.floor(x0-a*1.3-.5);x<=Math.ceil(x0+a*1.3+.5) && clear;x++)
        for(let y=Math.floor(y0-b*1.3-.5);y<=Math.ceil(y0+b*1.3+.5);y++) {
          if(((x-x0)/a)**2+((y-y0)/b)**2>2.3) continue;
          if(forbiddenEarth(x,y)) { clear=false; break; }
        }
      if(clear) { plan.ruralDirtPatches.push([x0,y0,a,b]); break; }
    }
    const variation=(seed+c.blockIndex)>>>0;
    const points: [number,number][] = u>size/2 ? [[u,v],[u+1.1+(variation%2)*.35,v+.6+(variation%3)*.25],
      [u+2.3+(variation%3)*.45,v+1.2+(variation%4)*.3]] :
      [[u,v],[u-.6-(variation%3)*.25,v+1.1+(variation%2)*.35],
      [u-2.2-(variation%4)*.3,v+2.3+(variation%3)*.45]];
    const firstTrack=plan.ruralTracks.length;
    for(let i=0;i<2;i++) {
      const a=points[i], b=points[i+1]; let fits=true;
      for(let t=0;t<=12;t++) {
        const x=Math.round(a[0]+(b[0]-a[0])*t/12),y=Math.round(a[1]+(b[1]-a[1])*t/12);
        if(!safeGround(x,y) || builtObjects.some(o=>x>=o.u && x<o.u+o.width && y>=o.v && y<o.v+o.height)) fits=false;
      }
      if(!fits) break;
      plan.ruralTracks.push([...a,...b,.16,i===0?.8:.45,i===0?.45:0]);
    }
    if(plan.ruralTracks.length>firstTrack) plan.ruralTracks[plan.ruralTracks.length-1][6]=0;
  }
  return plan;
}
export function validateCity(plan: CityPlan): { buildings: number; reachableCells: number; variants: number } {
  const roadAt=cachedRoadLookup(plan);
  const uses = new Map<string, CitySubBlock['use']>();
  for (const z of plan.subBlocks) {
    const b = plan.blocks[z.blockIndex];
    if (!b || z.left < b.left || z.right > b.right || z.top < b.top || z.bottom > b.bottom || z.left >= z.right || z.top >= z.bottom) throw new Error('Invalid sub-block bounds');
    for (let u = z.left; u < z.right; u++) for (let v = z.top; v < z.bottom; v++) {
      if (uses.has(key(u, v))) throw new Error('Overlapping sub-blocks');
      uses.set(key(u, v), z.use);
    }
  }
  for (const b of plan.blocks.filter(b => b.district !== 'village'))
    for (let u = b.left; u < b.right; u++) for (let v = b.top; v < b.bottom; v++)
      if (!uses.has(key(u, v))) throw new Error('Unassigned urban land use');
  for (const o of plan.objects.filter(o => o.entrance)) {
    const use = o.district === 'industrial' ? 'industry' : o.asset.startsWith('soviet-civic-') || o.civicRole || o.asset === 'soviet-district-bank' ? 'civic' : 'housing';
    if (cells(o).some(([u, v]) => o.district === 'village' ? uses.has(key(u, v)) : uses.get(key(u, v)) !== use && !(o.asset==='soviet-district-bank' && uses.get(key(u,v))==='housing'))) throw new Error(`Building outside assigned land use: ${o.asset}`);
  }
  const blocked = new Uint8Array(plan.size*plan.size), waterDecorations = new Set<string>();
  for (const o of plan.objects) for (const [u, v] of cells(o)) {
    const k = key(u, v);
    if (o.waterDecoration) {
      if (!o.asset.startsWith('urban-river-') || o.width !== 1 || o.height !== 1 || o.entrance || o.access ||
        !waterAt(plan, u, v) || plan.crossings.some(c => Math.abs(c - u) <= 2) || waterDecorations.has(k))
        throw new Error(`Invalid water decoration at ${k}`);
      waterDecorations.add(k);
      continue;
    }
    if (u<0 || v<0 || u>=plan.size || v>=plan.size || blocked[u*plan.size+v]!==0 || waterAt(plan, u, v) || roadAt(plan, u, v)) throw new Error(`Occupied road/water/overlap at ${k}`);
    blocked[u*plan.size+v]=1;
  }
  for (const tree of plan.trees) {
    const k = key(tree.u, tree.v);
    if (tree.u<0 || tree.v<0 || tree.u>=plan.size || tree.v>=plan.size || blocked[tree.u*plan.size+tree.v]!==0 || waterAt(plan, tree.u, tree.v) || roadAt(plan, tree.u, tree.v)) throw new Error(`Blocked tree site: ${k}`);
    blocked[tree.u*plan.size+tree.v]=1;
  }
  for (const role of ['fire', 'police'] as const) {
    const expected = plan.missingServiceArt.includes(role) ? 0 : plan.players <= 8 ? 1 : 2;
    if (plan.services.filter(site => site.role === role).length !== expected ||
      plan.objects.filter(o => o.civicRole === role).length !== expected) throw new Error(`Invalid ${role} station count`);
  }
  for (const site of plan.services) {
    const object = plan.objects[site.objectIndex];
    if (!object || object.civicRole !== site.role || !object.entrance) throw new Error('Service site does not identify its building');
    if (site.driveway.length !== 4 || site.roadConnection.length !== 2 ||
      !site.driveway.some(p => key(...p) === key(...object.entrance!))) throw new Error('Invalid emergency forecourt');
    for (const [u, v] of [...site.driveway, ...site.roadConnection])
      if (blocked[u*plan.size+v]!==0 || waterAt(plan, u, v)) throw new Error(`Blocked emergency driveway: ${u},${v}`);
    if (!site.roadConnection.every(([u, v]) => roadAt(plan, u, v))) throw new Error('Emergency driveway must directly join a street');
  }
  const visited = new Uint8Array(plan.size*plan.size);
  const queue = new Int32Array(plan.size*plan.size);
  let queued=0;
  // Integer flood-fill revisits each column thousands of times. Preserve the
  // exact river function, but evaluate its trigonometry once per column.
  const riverCenters:number[]=[];
  for(let u=0;u<plan.size;u++) riverCenters.push(riverCenterAt(plan,u));
  const passable = (u: number, v: number) => u >= 0 && v >= 0 && u < plan.size && v < plan.size && blocked[u*plan.size+v]===0 && (Math.abs(v-riverCenters[u])>=1.5 || plan.crossings.includes(u));
  const [su,sv]=plan.starts[0];
  if (passable(su,sv)) { visited[su*plan.size+sv]=1; queue[queued++]=su*plan.size+sv; }
  // Mark on enqueue and store integer cells. The old validator allocated four
  // coordinate arrays for every cell, including already-visited neighbours.
  for (let i = 0; i < queued; i++) {
    const u=Math.floor(queue[i]/plan.size),v=queue[i]%plan.size;
    for (let direction=0;direction<4;direction++) {
      const x=u+(direction===0?1:direction===1?-1:0), y=v+(direction===2?1:direction===3?-1:0);
      // Reject bounds BEFORE integer indexing, so opposite edges cannot alias.
      if(x<0 || y<0 || x>=plan.size || y>=plan.size) continue;
      const k=x*plan.size+y;
      if (visited[k] || blocked[k] || (Math.abs(y-riverCenters[x])<1.5 && !plan.crossings.includes(x))) continue;
      visited[k]=1; queue[queued++]=k;
    }
  }
  for (const point of [...plan.starts, ...plan.resources, ...plan.objects.flatMap(o => o.entrance ? [o.entrance] : o.access ? [o.access] : [])]) {
    if (point[0]<0 || point[1]<0 || point[0]>=plan.size || point[1]>=plan.size || !visited[point[0]*plan.size+point[1]]) throw new Error(`Unreachable start, resource or entrance: ${point}`);
  }
  if (plan.crossings.length !== Math.ceil(plan.players / 2) + 1 || new Set(plan.crossings).size !== plan.crossings.length || plan.crossings.some((u, i) => u <= plan.size * .2 || u >= plan.size * .8 || (i > 0 && u - plan.crossings[i - 1] < 4))) throw new Error('Crossings must be distinct and inside the city.');
  return { buildings: plan.objects.filter(o => o.entrance).length, reachableCells: queued, variants: new Set(plan.objects.filter(o => o.entrance).map(o => o.asset + ':' + o.mirrored)).size };
}
