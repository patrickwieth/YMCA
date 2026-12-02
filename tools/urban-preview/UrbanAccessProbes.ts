import { cells, key, roadAt, waterAt, type CityPlan } from './CityGenerator.js';

export interface UrbanAccessProbe {
  id: string;
  asset: string;
  road: [number, number];
  entrance: [number, number];
  corridor: [number, number][];
  waypoints?: [number, number][];
}

// Diagnostic only. Public map generation must never spawn these units.
// Constrain native movement to the actual alley, so going around the block
// cannot falsely pass an entrance/access test.
export function urbanAccessProbes(plan: CityPlan, maximum = 4, preferredAssets: readonly string[] = []): UrbanAccessProbe[] {
  const walks = new Set(plan.walkways.map(p => key(...p)));
  const blocked = new Set([...plan.objects.flatMap(cells), ...plan.trees.map(t => [t.u, t.v])].map(p => p.join(',')));
  const used = new Set(plan.services.flatMap(s => [...s.driveway, ...s.roadConnection]).map(p => p.join(',')));
  for (const u of plan.crossings) for (const v of [plan.river - 5, plan.river + 5]) used.add(key(u, v));
  const result: UrbanAccessProbe[] = [];
  const families = new Set<string>();
  const preferred = new Set(preferredAssets);
  const isPark = (o: CityPlan['objects'][number]) => !!o.access && plan.subBlocks.some(z => z.use === 'park' && o.u >= z.left && o.u < z.right && o.v >= z.top && o.v < z.bottom);
  const candidates = [...plan.objects].sort((a, b) => Number(isPark(b)) - Number(isPark(a)) || Number(!preferred.has(a.asset)) - Number(!preferred.has(b.asset)));
  let parkProbes = 0;
  for (const object of candidates) {
    const park = isPark(object);
    const target = park ? object.access : object.entrance;
    if (!target || (park && parkProbes >= Math.ceil(maximum / 2)) || object.civicRole || object.district === 'industrial' || object.asset === 'soviet-district-bank' ||
      families.has(object.asset) || roadAt(plan, ...target)) continue;
    const queue: [number, number][] = [target];
    const parents = new Map<string, [number, number] | null>([[key(...target), null]]);
    let road: [number, number] | undefined;
    for (let i = 0; i < queue.length && i < 128; i++) {
      const [u, v] = queue[i];
      if (roadAt(plan, u, v)) { road = [u, v]; break; }
      for (const next of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]] as [number, number][]) {
        const k = key(...next);
        if (parents.has(k) || blocked.has(k) || used.has(k) || waterAt(plan, ...next) ||
          next.some(n => n < 0 || n >= plan.size) || (!walks.has(k) && !roadAt(plan, ...next))) continue;
        parents.set(k, [u, v]); queue.push(next);
      }
    }
    if (!road) continue;
    const path: [number, number][] = [];
    for (let point: [number, number] | null = road; point; point = parents.get(key(...point))!) path.push(point);
    if (path.length < 3 || path.length > (park ? 16 : 7) || path.some(p => used.has(key(...p)))) continue;
    // Include nearby branches of the same lane for native diagonal cornering,
    // but no off-network cells or distant street detours.
    const corridor = plan.walkways.filter(p => !blocked.has(key(...p)) && !used.has(key(...p)) &&
      path.some(q => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) <= 1));
    if (!corridor.some(p => key(...p) === key(...road!))) corridor.push(road);
    for (const p of corridor) used.add(key(...p));
    families.add(object.asset);
    // Open parks AND shared residential courts are traversable: an unconstrained
    // shortest route may legitimately shortcut the painted lane. Adjacent native
    // waypoints test that the actual lane works without invisible blockers or
    // widening the declared corridor to hide an inaccessible entrance.
    result.push({ id: `urban.generated.alley-probe.${result.length}`, asset: object.asset, road, entrance: target, corridor, waypoints: path });
    if (park) parkProbes++;
    if (result.length === maximum) break;
  }
  return result;
}
