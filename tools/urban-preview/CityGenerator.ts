export interface CityAsset {
  id: string; category: string; size: [number, number];
  civicRole?: 'fire' | 'police';
  frontage?: 'u' | 'v';
  site_size?: [number, number];
  industrialOnly?: boolean;
  maxPerMap?: number;
  ground_in_cutout?: [number, number];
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
}
export interface CityBlock {
  left: number; right: number; top: number; bottom: number; district: District;
  form: 'perimeter' | 'quay-court' | 'civic-square' | 'village-lanes' | 'open-land' | 'industrial-yard';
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
  riverReach: [number, number];
  civicAprons: [number, number, number, number][];
  walkways: [number, number][];
  services: CityServiceSite[];
  missingServiceArt: ('fire' | 'police')[];
}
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
  let width = asset.size[0] >= 150 ? 2 : 1, height = width;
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
export function districtForAsset(id: string): District {
  if (/village|snow-log|wooden-utility/.test(id)) return 'village';
  if (/warehouse|workshop|factory|pumpjack|refinery/.test(id)) return 'industrial';
  return 'residential';
}
export function generateCity(seed: number, players: number, catalog: CityAsset[]): CityPlan {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('Seed must be an unsigned 32-bit integer.');
  if (!Number.isInteger(players) || players < 2 || players > 16) throw new Error('Supported player counts: 2 through 16.');
  const random = randomSource(seed);
  const pick = <T>(values: T[]) => values[Math.floor(random() * values.length)];
  const size = 56 + Math.max(0, Math.ceil((players - 4) / 2)) * 8;
  const plan: CityPlan = { version: 1, seed, players, size, river: size / 2, reflected: (seed & 1) !== 0, columns: [], rows: [], crossings: [], streets: [], trees: [], gardens: [], starts: [], resources: [], objects: [], industrialCenters: [], blocks: [], parcels: [], riverReach: [0, 0], civicAprons: [], walkways: [], services: [], missingServiceArt: [] };
  // Streets vary in spacing. Bank roads join all streets on each side of the canal.
  for (let u = 5; u < size - 5; u += 8 + Math.floor(random() * 4)) plan.columns.push(u);
  // Do not squeeze an unusable sliver between the final street and the edge road.
  if (size - 5 - plan.columns[plan.columns.length - 1] < 7) plan.columns.pop();
  plan.columns.push(size - 5);
  for (let v = 12; v < plan.river - 3; v += 8 + Math.floor(random() * 3)) plan.rows.push(v);
  for (let v = plan.river + 3; v < size - 12; v += 8 + Math.floor(random() * 3)) plan.rows.push(v);
  plan.rows.push(6, plan.river - 3, plan.river + 3, size - 7, size - 12);
  plan.rows = [...new Set(plan.rows)].filter(v => Math.abs(v - plan.river) === 3 ||
    (Math.abs(v - (plan.river - 3)) >= 7 && Math.abs(v - (plan.river + 3)) >= 7))
    .sort((a, b) => a - b);
  const candidates = plan.columns.filter(u => u > size * .2 && u < size * .8);
  const bridgeCount = players <= 8 ? 3 : 4;
  plan.crossings = Array.from({ length: bridgeCount }, (_, i) => candidates[Math.round(i * (candidates.length - 1) / (bridgeCount - 1))]);
  // Main bridge approaches run through; local streets end at junctions instead
  // of projecting every block boundary into a complete rural grid.
  for (const [i, u] of plan.columns.entries()) {
    if (i === 0 || i === plan.columns.length - 1) continue;
    const arterial = plan.crossings.includes(u);
    plan.streets.push({ axis: 'v', fixed: u, start: arterial ? 6 : 12, end: arterial ? size - 7 : size - 12, tier: arterial ? 'arterial' : 'local' });
  }
  for (const [i, v] of plan.rows.entries()) {
    const approach = v === 6 || v === size - 7;
    const arterial = Math.abs(v - plan.river) === 3 || Math.abs(v - size / 4) < 4 || Math.abs(v - size * 3 / 4) < 4;
    const trim = !approach && !arterial && plan.columns.length > 6;
    plan.streets.push({ axis: 'u', fixed: v,
      start: approach ? 5 : plan.columns[trim && i % 2 ? 2 : 1],
      end: approach ? size - 5 : plan.columns[plan.columns.length - (trim && !(i % 2) ? 3 : 2)],
      tier: approach ? 'approach' : arterial ? 'arterial' : 'local' });
  }
  // Plan districts and their parcels before placing any actors. River geometry
  // must already be final when starts, services and foundations are checked.
  const west = (seed & 1) === 0;
  plan.industrialCenters = [[plan.columns[west ? 2 : plan.columns.length - 3] + 2, plan.river - 9], [plan.columns[west ? plan.columns.length - 3 : 2] + 2, plan.river + 8]];
  const rows = [10, ...plan.rows.filter(v => v >= 12 && v <= size - 12), size - 10];
  for (let xi = 0; xi < plan.columns.length - 1; xi++) for (let yi = 0; yi < rows.length - 1; yi++) {
    const left = plan.columns[xi] + 1, right = plan.columns[xi + 1];
    const top = rows[yi] + 1, bottom = rows[yi + 1];
    if (top <= plan.river + 1 && bottom >= plan.river - 1) continue;
    const fringe = left < 12 || right > size - 12 || top < 15 || bottom > size - 15;
    // A working compound is an actual block, not a radius that swallows most
    // of the residential core on smaller maps.
    const industrial = plan.industrialCenters.some(([u, v]) => u >= left && u < right && v >= top && v < bottom);
    const district: District = industrial ? 'industrial' : fringe ? 'village' : 'residential';
    const waterfront = bottom === plan.river - 3 || top === plan.river + 4;
    const villageLane = (top < 15 || bottom > size - 15) && plan.crossings.some(u => Math.abs(u - (left + right) / 2) < 7);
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
        Math.abs(b.left + b.right - campus.left - campus.right) - Math.abs(b.top + b.bottom - campus.top - campus.bottom))[0];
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
      let index = 0;
      for (let at = start; at + 2 <= end; index++) {
        const remaining = end - at;
        const span = remaining === 3 || ((index + blockIndex) % 3 === 0 && remaining >= 5) ? 3 : 2;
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
  // A civic/garden centre tied to a central bridge; large cities have one on each bank.
  // Reserve it before services and landmarks so it cannot become a random gap.
  const squares: CityBlock[] = [];
  for (const side of players <= 8 ? [seed % 2] : [0, 1]) {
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
  for (let side = 0; side < 2; side++) for (let i = 0; i < (side === 0 ? Math.ceil(players / 2) : Math.floor(players / 2)); i++) {
    const sidePlayers = side === 0 ? Math.ceil(players / 2) : Math.floor(players / 2);
    const u = Math.round((i + .5) * size / sidePlayers);
    const v = side === 0 ? 6 : size - 7;
    plan.starts.push([u, v]);
    for (let du = -4; du <= 4; du++) for (let dv = -4; dv <= 4; dv++) reserved.add(key(u + du, v + dv));
    const oreV = side === 0 ? 2 : size - 3;
    for (let du = -2; du <= 2; du++) for (let dv = -2; dv <= 2; dv++) {
      plan.resources.push([u + du, oreV + dv]); reserved.add(key(u + du, oreV + dv));
    }
  }
  const structures = catalog.filter(a => ['building', 'building-group'].includes(a.category));
  const special = new Set(['soviet-district-bank', 'soviet-oil-pumpjack', 'soviet-compact-refinery', 'soviet-oil-pumpjack-yard', 'soviet-refinery-powerhouse', 'soviet-village-shop', 'wooden-utility-hall', 'city-shop-block']);
  const civicAssets = structures.filter(a => a.id.startsWith('soviet-civic-') || a.civicRole);
  const landmarks = civicAssets.filter(a => !a.civicRole && a.id !== 'soviet-civic-service-station' && a.id !== 'soviet-civic-bridge-keeper');
  const ordinary = structures.filter(a => !special.has(a.id) && !civicAssets.includes(a));
  const pools = Object.fromEntries((['residential', 'industrial', 'village'] as District[]).map(d => [d, ordinary.filter(a => districtForAsset(a.id) === d)])) as Record<District, CityAsset[]>;
  for (const pool of Object.values(pools)) if (!pool.length) throw new Error('Missing district building assets.');
  const buildingUse = new Map<string, number>();
  // Balance original source families, not reflected variants. Failed placements
  // never consume a turn; otherwise large or awkward buildings silently vanish.
  function leastUsed(pool: CityAsset[]) {
    return pool.map(asset => ({ asset, count: buildingUse.get(asset.id) ?? 0, tie: random() }))
      .sort((a, b) => a.count - b.count || a.tie - b.tie).map(entry => entry.asset);
  }
  const villagePool = [...pools.village, ...structures.filter(a => ['city-shop-block', 'soviet-village-shop', 'wooden-utility-hall'].includes(a.id))];
  function villageCandidates() {
    // Include the community families without turning every other cottage into
    // a shop or assembly hall. Their quota is shared across all village blocks.
    return leastUsed(villagePool.filter(a => pools.village.includes(a) ||
      (buildingUse.get(a.id) ?? 0) < (players <= 8 ? 1 : 2)));
  }
  // Keep the inward-facing top row's shared access band out of side-wing
  // parcels. Door routing must not silently consume the next planned house lot.
  const plannedParcelCells = new Set<string>();
  for (const p of plan.parcels) for (let u = p.u; u < p.u + p.width; u++) for (let v = p.v; v < p.v + p.height; v++)
    plannedParcelCells.add(key(u, v));
  const occupied = new Set<string>();
  const entrances = new Set<string>();
  const emergencyClearance = new Set<string>();
  const within = (u: number, v: number) => u >= 0 && v >= 0 && u < size && v < size;
  function place(asset: CityAsset, u: number, v: number, district: District, mirrored: boolean, building: boolean, protectParcels = false, ownParcel?: CityParcel): boolean {
    const [width, height] = building ? buildingFootprint(asset, mirrored) : [1, 1];
    // Horizontal reflection swaps the isometric ground axes, not just the PNG.
    const facesU = asset.frontage === 'u' ? !mirrored : mirrored;
    const entrance: [number, number] = facesU ? [u + width, v + Math.floor(height / 2)] : [u + Math.floor(width / 2), v + height];
    const object: CityObject = { asset: asset.id, u, v, width, height, mirrored, district, ...(building ? { entrance } : {}), ...(asset.civicRole ? { civicRole: asset.civicRole } : {}) };
    const footprint = cells(object);
    if (footprint.some(([x, y]) => !within(x, y) || waterAt(plan, x, y) || (building && Math.abs(y - riverCenterAt(plan, x)) < 3) || roadAt(plan, x, y) || occupied.has(key(x, y)) || emergencyClearance.has(key(x, y)) || (reserved.has(key(x, y)) && !(asset.category === 'prop' && plan.civicAprons.some(([l, t, r, b]) => x >= l && x < r && y >= t && y < b))) || entrances.has(key(x, y)))) return false;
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
    if (building) buildingUse.set(asset.id, (buildingUse.get(asset.id) ?? 0) + 1);
    return true;
  }
  function near(assetId: string, u: number, v: number, district: District) {
    const asset = structures.find(a => a.id === assetId);
    if (!asset) throw new Error(`Missing civic/industrial asset: ${assetId}`);
    const mirrored = random() < .5;
    for (let radius = 0; radius <= 7; radius++) for (let du = -radius; du <= radius; du++) for (let dv = -radius; dv <= radius; dv++) {
      if (Math.abs(du) + Math.abs(dv) === radius && place(asset, u + du, v + dv, district, mirrored, true)) return;
    }
    throw new Error(`No connected parcel for ${assetId}`);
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
      const mirrored = random() < .5;
      const facesU = asset.frontage === 'u' ? !mirrored : mirrored;
      const side = wanted === 2 ? i : seed % 2;
      const targetU = size * (role === 'fire' ? (side ? .67 : .33) : (side ? .33 : .67));
      const targetV = size * (side ? .7 : .3);
      const candidates: [number, number][] = [];
      for (const street of facesU ? plan.columns : plan.rows) for (let along = 14; along < size - 16; along++) {
        const u = facesU ? street - 4 : along, v = facesU ? along : street - 4;
        if (u < 12 || u + 2 > size - 12 || v < 12 || v + 2 > size - 12 ||
          (side === 0 ? v + 4 >= plan.river - 2 : v <= plan.river + 3)) continue;
        candidates.push([u, v]);
      }
      candidates.sort((a, b) => (Math.abs(a[0] - targetU) + Math.abs(a[1] - targetV)) -
        (Math.abs(b[0] - targetU) + Math.abs(b[1] - targetV)) || a[0] - b[0] || a[1] - b[1]);
      let placed = false;
      for (const [u, v] of candidates) {
        const driveway: [number, number][] = [], roadConnection: [number, number][] = [];
        for (let lane = 0; lane < 2; lane++) {
          for (let depth = 2; depth < 4; depth++) driveway.push(facesU ? [u + depth, v + lane] : [u + lane, v + depth]);
          roadConnection.push(facesU ? [u + 4, v + lane] : [u + lane, v + 4]);
        }
        if (!roadConnection.every(([x, y]) => roadAt(plan, x, y)) ||
          [...driveway, ...roadConnection].some(([x, y]) => !within(x, y) || waterAt(plan, x, y) || occupied.has(key(x, y)) || reserved.has(key(x, y)) || emergencyClearance.has(key(x, y)))) continue;
        if (!place(asset, u, v, 'residential', mirrored, true)) continue;
        for (const point of [...driveway, ...roadConnection]) emergencyClearance.add(key(...point));
        for (const point of driveway) reserved.add(key(...point));
        plan.civicAprons.push(facesU ? [u + 2, v, u + 4, v + 2] : [u, v + 2, u + 2, v + 4]);
        plan.services.push({ role, objectIndex: plan.objects.length - 1, driveway, roadConnection });
        placed = true; break;
      }
      if (!placed) throw new Error(`No street-facing ${role} parcel on bank ${side}`);
    }
  }
  // Banks are civic objectives, not one repeated facade in every housing block.
  const civicCrossings = players <= 8 ? [plan.crossings[1]] : [plan.crossings[1], plan.crossings[2]];
  for (const u of civicCrossings) {
    near('soviet-district-bank', u + 2, plan.river - 6, 'residential');
    near('soviet-district-bank', u + 2, plan.river + 4, 'residential');
  }
  if (structures.some(a => a.id === 'soviet-civic-bridge-keeper'))
    for (let i = 0; i < (players <= 8 ? 1 : 2); i++) {
      const side = (i + seed) % 2;
      near('soviet-civic-bridge-keeper', plan.crossings[1] - 3, plan.river + (side ? 4 : -5), 'residential');
    }
  for (const [side, [u, v]] of plan.industrialCenters.entries()) {
    // Source variants replace, never multiply, the paired income objectives.
    // Each bank still has one $30 refinery and one $20 pumpjack.
    const refinery = side === (seed & 1) && structures.some(a => a.id === 'soviet-refinery-powerhouse') ? 'soviet-refinery-powerhouse' : 'soviet-compact-refinery';
    const pumpjack = side !== (seed & 1) && structures.some(a => a.id === 'soviet-oil-pumpjack-yard') ? 'soviet-oil-pumpjack-yard' : 'soviet-oil-pumpjack';
    near(refinery, u, v, 'industrial');
    near(pumpjack, u + 3, v, 'industrial');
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
    near(landmarks[(seed + i) % landmarks.length].id, square ? square.left : plan.crossings[i % plan.crossings.length] + 2,
      square ? square.top : plan.river + (i % 2 ? -10 : 7), 'residential');
    const landmark = plan.objects[plan.objects.length - 1];
    const apron: [number, number, number, number] = [landmark.u - 1, landmark.v - 1, landmark.u + landmark.width + 2, landmark.v + landmark.height + 2];
    plan.civicAprons.push(apron);
    for (let u = apron[0]; u < apron[2]; u++) for (let v = apron[1]; v < apron[3]; v++) reserved.add(key(u, v));
  }
  // Civic wings frame the garden. Do not mix miniature multi-storey shop art
  // into these frontages merely to increase the building count.
  for (const square of squares) {
    if (!landmarks.length) continue;
    let placed = 0;
    for (const [u, v] of [[square.right - 2, square.top], [square.left, square.bottom - 2], [square.right - 2, square.bottom - 2], [square.left, square.top]]) {
      const wing = leastUsed(landmarks)[0];
      if (place(wing, u, v, 'residential', false, true) && ++placed === 2) break;
    }
  }
  // Track original families across block boundaries and both sides of a street.
  // A reflection is an orientation, never a second architectural family.
  const streetFamilies = new Map<string, string[]>();
  const residentialUse = new Map<string, number>();
  function placeFrontage(parcel: CityParcel, candidates = pools.residential) {
    const { u, v, mirrored, street } = parcel;
    const history = streetFamilies.get(street) ?? [];
    const ranked = candidates.filter(asset => {
      const block = plan.blocks[parcel.blockIndex];
      const inwardFacing = parcel.street.startsWith('court:') || (mirrored ? u === block.left : v === block.top);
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
      score: (history.slice(-2).includes(asset.id) ? 10000 : 0) +
        history.filter(id => id === asset.id).length * 100 +
        ((buildingUse.get(asset.id) ?? 0) === 0 ? -1000 : 0) +
        (residentialUse.get(asset.id) ?? 0) +
        (parcel.width * parcel.height - buildingFootprint(asset, mirrored).reduce((a, b) => a * b)) * 50 + random(),
    })).sort((a, b) => a.score - b.score);
    for (const { asset } of ranked) {
      if (!place(asset, u, v, 'residential', mirrored, true, true, parcel)) continue;
      history.push(asset.id);
      streetFamilies.set(street, history);
      residentialUse.set(asset.id, (residentialUse.get(asset.id) ?? 0) + 1);
      // place() has reserved the actual connected approach. Do not blanket-
      // pave the rest of a broad parcel around a one-cell house: remaining
      // cells can become developed sites after all entrances are fixed.
      return true;
    }
    return false;
  }
  for (const [blockIndex, block] of plan.blocks.entries()) {
    const { left, right, top, bottom, district } = block;
    if (block.form === 'open-land' || block.form === 'civic-square') continue;
    const pool = pools[district];
    if (district === 'residential') {
      // Institutions not accommodated around the main square get a street plot,
      // at most one per housing block: schools/universities are not apartment rows.
      let institutionPlaced = false;
      for (const parcel of plan.parcels.filter(p => p.blockIndex === blockIndex)) {
        const missing = landmarks.filter(a => !buildingUse.has(a.id));
        if (!institutionPlaced && missing.length && placeFrontage(parcel, missing)) institutionPlaced = true;
        else placeFrontage(parcel);
      }
      continue;
    }
    if (district === 'village') {
      // Put the supplied entrance facades towards actual lanes. A house behind
      // the opposite road edge previously needed a U-shaped path around its own
      // back, producing repeated ladder patterns instead of village driveways.
      const setback = (seed + blockIndex) % 2;
      for (let u = left; u < right; u += 2 + Math.floor(random() * 2)) {
        for (const asset of villageCandidates()) {
          const [width, height] = buildingFootprint(asset, false);
          const v = bottom - height - Math.min(setback, Math.max(0, bottom - top - height));
          if (u + width <= right && v >= top && roadAt(plan, u + Math.floor(width / 2), bottom) &&
            place(asset, u, v, district, false, true)) break;
        }
      }
      for (let v = top; v < bottom - 2; v += 3) {
        for (const asset of villageCandidates()) {
          const [width, height] = buildingFootprint(asset, true);
          const u = right - width - Math.min(setback, Math.max(0, right - left - width));
          if (v + height <= bottom && u >= left && roadAt(plan, right, v + Math.floor(height / 2)) &&
            place(asset, u, v, district, true, true)) break;
        }
      }
      continue;
    }
    // Give every industrial family a fitting perimeter plot before repetition.
    // The coarse three-cell fill grid can miss valid two-cell slots beside the
    // refinery/pumpjack, so coverage allocation examines every perimeter cell.
    for (const asset of leastUsed(pool).filter(a => !buildingUse.has(a.id))) {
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
  // Occupy remaining urban space with complete, source-sized landscape sites.
  // Sites share a narrow, connected alley network, not a halo of empty paving
  // around every object. Formal reserved squares may receive landscape sites;
  // actual door routes, emergency aprons, streets and starts remain protected.
  const courtAssets = catalog.filter(a => a.category === 'courtyard');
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
  function courtRoute(site: CityObject): [number, number][] | undefined {
    const start: [number, number] = site.mirrored ? [site.u + site.width, site.v + Math.floor(site.height / 2)] :
      [site.u + Math.floor(site.width / 2), site.v + site.height];
    if (!within(...start) || occupied.has(key(...start)) || waterAt(plan, ...start)) return;
    const index = (x: number, y: number) => x * size + y;
    const first = index(...start), queue = [first], parent = new Map<number, number>([[first, -1]]);
    for (let i = 0; i < queue.length && i < 256; i++) {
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
  for (const [blockIndex, block] of plan.blocks.entries()) {
    if (block.district === 'village') continue;
    const { left, right, top, bottom } = block;
    const formal = block.form === 'civic-square' || block.form === 'quay-court';
    const pool = courtAssets.filter(a => (!a.industrialOnly || block.district === 'industrial') &&
      (block.district === 'industrial' ? /parking|service-yard/.test(a.id) : formal ? !/parking|service-yard/.test(a.id) : true));
    const sites: [number, number][] = [];
    for (let u = left; u < right; u++) for (let v = top; v < bottom; v++) sites.push([u, v]);
    // Start near the middle, then fill usable bays without a repetitive scan-line
    // bias. Seeded ties retain exact native/TypeScript planner parity.
    const rankedSites = sites.map(point => ({ point, distance: Math.abs(point[0] - (left + right - 2) / 2) + Math.abs(point[1] - (top + bottom - 2) / 2), tie: random() }))
      .sort((a, b) => a.distance - b.distance || a.tie - b.tie);
    const localUse = new Map<string, number>();
    for (const { point: [u, v] } of rankedSites) {
      if (courtUnavailable.has(key(u, v))) continue;
      // One playground/monument per block is a place, not an asset showroom.
      // Additional pockets may repeat planting or small parks, with open lanes.
      const ranked = pool.filter(a => (!a.maxPerMap || (courtUse.get(a.id) ?? 0) < a.maxPerMap) &&
        (!/playground|monument-square/.test(a.id) || !localUse.has(a.id)))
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
          plan.objects.push(site);
          for (const [x, y] of cells(site)) { occupied.add(key(x, y)); courtUnavailable.add(key(x, y)); }
          for (const [x, y] of access) { entrances.add(key(x, y)); courtUnavailable.add(key(x, y)); laneNetwork.add(key(x, y)); }
          courtUse.set(asset.id, (courtUse.get(asset.id) ?? 0) + 1);
          localUse.set(asset.id, (localUse.get(asset.id) ?? 0) + 1);
          placed = true; break;
        }
        if (placed) break;
      }
    }
  }
  // One-cell residual urban bays receive complete small garden/service plots, not
  // a broad anonymous paved square. Do this only after larger compounds and
  // their connected lanes are fixed. Production access is never overwritten.
  const smallGarden = catalog.find(a => a.id === 'urban-court-small-garden');
  const smallService = catalog.find(a => a.id === 'urban-court-small-service');
  const smallPlay = catalog.find(a => a.id === 'urban-court-small-playcorner');
  const smallSeat = catalog.find(a => a.id === 'urban-court-small-seat');
  const winterSeat = catalog.find(a => a.id === 'urban-court-small-winter-seat');
  const picnic = catalog.find(a => a.id === 'urban-court-small-picnic');
  const shrubs = catalog.find(a => a.id === 'urban-court-small-winter-shrubs');
  const fountains = catalog.filter(a => a.id === 'urban-court-small-fountain-round' || a.id === 'urban-court-small-fountain-tiered');
  const fountainBlocks = new Set<string>();
  let fountainUse = 0;
  const playBlocks = new Set(plan.blocks.filter(b => plan.objects.some(o => o.asset === 'urban-court-playground' &&
    o.u >= b.left && o.u < b.right && o.v >= b.top && o.v < b.bottom)).map(b => key(b.left, b.top)));
  if (smallGarden && smallService) for (const block of plan.blocks.filter(b => b.district !== 'village'))
    for (let u = block.left; u < block.right; u++) for (let v = block.top; v < block.bottom; v++) {
      if (!courtFits(u, v, 1, 1)) continue;
      const neighbors = [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]];
      let broadensIntoSquare = false;
      for (let x = Math.max(block.left, u - 1); x <= Math.min(u, block.right - 2); x++)
        for (let y = Math.max(block.top, v - 1); y <= Math.min(v, block.bottom - 2); y++) {
          let laneCells = 0;
          for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++)
            if ((x + dx === u && y + dy === v) || entrances.has(key(x + dx, y + dy))) laneCells++;
          if (laneCells === 4) broadensIntoSquare = true;
        }
      // Extend a narrow connected alley, but do not turn adjacent leftover
      // plots into a second lane or an anonymous square. Other pockets are planted.
      if (!broadensIntoSquare && neighbors.some(([x, y]) => laneNetwork.has(key(x, y)) || roadAt(plan, x, y))) {
        entrances.add(key(u, v)); laneNetwork.add(key(u, v)); courtUnavailable.add(key(u, v));
        continue;
      }
      const blockKey = key(block.left, block.top);
      const detail = block.district === 'industrial' || (u + 3 * v + seed) % 5 === 0 ? smallService :
        fountains.length && !fountainBlocks.has(blockKey) && (fountainUse < fountains.length || (u + v + seed) % 11 === 0) ? fountains[fountainUse % fountains.length] :
        smallPlay && !playBlocks.has(blockKey) && (u + v + seed) % 4 === 0 ? smallPlay :
        winterSeat && (u + v + seed) % 4 === 0 ? winterSeat :
        picnic && (u + 3 * v + seed) % 7 === 1 ? picnic :
        smallSeat && (u + 7 * v + seed) % 3 === 0 ? smallSeat :
        shrubs && (u + v + seed) % 2 === 0 ? shrubs : smallGarden;
      if (fountains.includes(detail)) { fountainBlocks.add(blockKey); fountainUse++; }
      if (detail === smallPlay) playBlocks.add(blockKey);
      plan.objects.push({ asset: detail.id, u, v, width: 1, height: 1, mirrored: ((u + v + seed) & 1) === 1, district: block.district });
      occupied.add(key(u, v)); courtUnavailable.add(key(u, v));
    }
  // Furnish shared spaces deliberately, instead of scattering every bench and
  // lamp at random. They retain native art and stay clear of the access lanes.
  const bench = catalog.find(a => a.id === 'urban-bench');
  const lamp = catalog.find(a => a.id === 'urban-streetlamp');
  for (const [left, top, right, bottom] of plan.civicAprons) {
    if (bench) for (let u = left; u < right; u += 2) place(bench, u, bottom - 1, 'residential', false, false);
    if (lamp) for (const [u, v] of [[left, top], [right - 1, bottom - 1]]) place(lamp, u, v, 'residential', false, false);
  }
  for (const block of plan.blocks.filter(b => b.district === 'residential' && b.right - b.left >= 7 && b.bottom - b.top >= 7)) {
    const u = Math.floor((block.left + block.right) / 2), v = Math.floor((block.top + block.bottom) / 2);
    if (bench) place(bench, u, v, 'residential', false, false);
    if (lamp) place(lamp, u + 1, v, 'residential', false, false);
  }
  // Existing native winter-tree art, planted in courts/gardens and rural groves.
  // Keep physical trunks and canopies away from streets, access paths and bases.
  function tree(u: number, v: number) {
    const inGarden = plan.gardens.some(([l, t, r, b]) => u >= l && u < r && v >= t && v < b);
    if (!within(u, v) || occupied.has(key(u, v)) || entrances.has(key(u, v)) || emergencyClearance.has(key(u, v)) ||
      (reserved.has(key(u, v)) && !inGarden) || Math.abs(v - riverCenterAt(plan, u)) < 3 ||
      plan.starts.some(([x, y]) => Math.max(Math.abs(x - u), Math.abs(y - v)) < 6)) return;
    for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++)
      if (roadAt(plan, u + du, v + dv) || emergencyClearance.has(key(u + du, v + dv))) return;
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
    } else if (b.district === 'residential') {
      for (let u = b.left + 3; u < b.right - 2; u += 3)
        for (let v = b.top + 3; v < b.bottom - 2; v += 3) tree(u, v);
    }
  }
  for (const [l, t, r, b] of plan.gardens) {
    for (let u = l; u < r; u += 2) { tree(u, t); tree(u, b - 1); }
    for (let v = t + 2; v < b - 1; v += 2) { tree(l, v); tree(r - 1, v); }
  }
  // Details use independent native actors, outside both road cells and reserved door cells.
  const details = catalog.filter(a => ['parked-vehicle', 'yard-prop', 'prop'].includes(a.category));
  if (details.length) for (let i = 0; i < size * 3; i++) {
    const u = 5 + Math.floor(random() * (size - 10));
    const v = 10 + Math.floor(random() * (size - 20));
    if (!plan.objects.some(o => o.entrance && Math.abs(o.u - u) + Math.abs(o.v - v) <= 3)) continue;
    const district: District = u < 12 || u > size - 12 || v < 15 || v > size - 15 ? 'village' : 'residential';
    const pool = details.filter(a => district === 'village' ? a.category === 'yard-prop' : a.category !== 'yard-prop');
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
  plan.walkways = [...entrances].map(value => value.split(',').map(Number) as [number, number]);
  return plan;
}
export function validateCity(plan: CityPlan): { buildings: number; reachableCells: number; variants: number } {
  const blocked = new Set<string>(), waterDecorations = new Set<string>();
  for (const o of plan.objects) for (const [u, v] of cells(o)) {
    const k = key(u, v);
    if (o.waterDecoration) {
      if (!o.asset.startsWith('urban-river-') || o.width !== 1 || o.height !== 1 || o.entrance || o.access ||
        !waterAt(plan, u, v) || plan.crossings.some(c => Math.abs(c - u) <= 2) || waterDecorations.has(k))
        throw new Error(`Invalid water decoration at ${k}`);
      waterDecorations.add(k);
      continue;
    }
    if (blocked.has(k) || waterAt(plan, u, v) || roadAt(plan, u, v)) throw new Error(`Occupied road/water/overlap at ${k}`);
    blocked.add(k);
  }
  for (const tree of plan.trees) {
    const k = key(tree.u, tree.v);
    if (blocked.has(k) || waterAt(plan, tree.u, tree.v) || roadAt(plan, tree.u, tree.v)) throw new Error(`Blocked tree site: ${k}`);
    blocked.add(k);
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
      if (blocked.has(key(u, v)) || waterAt(plan, u, v)) throw new Error(`Blocked emergency driveway: ${u},${v}`);
    if (!site.roadConnection.every(([u, v]) => roadAt(plan, u, v))) throw new Error('Emergency driveway must directly join a street');
  }
  const visited = new Set<string>();
  const queue: [number, number][] = [plan.starts[0]];
  const passable = (u: number, v: number) => u >= 0 && v >= 0 && u < plan.size && v < plan.size && !blocked.has(key(u, v)) && (!waterAt(plan, u, v) || plan.crossings.includes(u));
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i];
    if (!passable(u, v) || visited.has(key(u, v))) continue;
    visited.add(key(u, v));
    queue.push([u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]);
  }
  for (const point of [...plan.starts, ...plan.resources, ...plan.objects.flatMap(o => o.entrance ? [o.entrance] : o.access ? [o.access] : [])]) {
    if (!visited.has(key(...point))) throw new Error(`Unreachable start, resource or entrance: ${point}`);
  }
  if (new Set(plan.crossings).size !== plan.crossings.length || plan.crossings.some(u => u <= plan.size * .2 || u >= plan.size * .8)) throw new Error('Crossings must be distinct and inside the city.');
  return { buildings: plan.objects.filter(o => o.entrance).length, reachableCells: visited.size, variants: new Set(plan.objects.filter(o => o.entrance).map(o => o.asset + ':' + o.mirrored)).size };
}
