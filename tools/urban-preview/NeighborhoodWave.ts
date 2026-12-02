/** Pure, bounded WFC kernel shared by Node and the embedded Jint planner.
 * Domains/supports are bitsets (at most 30 states). No I/O or runtime imports. */
export interface WaveEdge { a: number; b: number; supports: number[] }
export interface WaveResult { choices: number[]; decisions: number; backtracks: number; propagations: number }
export function collapseWave(sizes: number[], edges: WaveEdge[], random: () => number,
  weights: number[][] = [], budget = 2048): WaveResult {
  if (sizes.some(n => !Number.isInteger(n) || n < 1 || n > 30)) throw new Error('Invalid wave domain size');
  const arcs: { to: number; support: number[] }[][] = sizes.map(() => []);
  for (const e of edges) {
    if (!sizes[e.a] || !sizes[e.b] || e.a === e.b || e.supports.length !== sizes[e.a]) throw new Error('Invalid wave edge');
    const reverse = Array(sizes[e.b]).fill(0) as number[];
    for (let a = 0; a < sizes[e.a]; a++) {
      if (e.supports[a] < 0 || e.supports[a] >= 2 ** sizes[e.b]) throw new Error('Invalid wave support mask');
      for (let b = 0; b < sizes[e.b]; b++) if (e.supports[a] & (1 << b)) reverse[b] |= 1 << a;
    }
    arcs[e.a].push({ to: e.b, support: e.supports });
    arcs[e.b].push({ to: e.a, support: reverse });
  }
  let decisions = 0, backtracks = 0, propagations = 0;
  function propagate(domains: number[], queue: number[]): boolean {
    for (let q = 0; q < queue.length; q++) {
      const from = queue[q];
      for (const arc of arcs[from]) {
        let allowed = 0;
        for (let i = 0; i < sizes[from]; i++) if (domains[from] & (1 << i)) allowed |= arc.support[i];
        const next = domains[arc.to] & allowed;
        if (!next) return false;
        if (next !== domains[arc.to]) { domains[arc.to] = next; queue.push(arc.to); propagations++; }
      }
    }
    return true;
  }
  function search(domains: number[]): number[] | undefined {
    let chosen = -1, entropy = Infinity;
    for (let n = 0; n < domains.length; n++) {
      if ((domains[n] & (domains[n] - 1)) === 0) continue;
      let total = 0, weightedLog = 0;
      for (let i = 0; i < sizes[n]; i++) if (domains[n] & (1 << i)) {
        const w = weights[n]?.[i] ?? 1;
        if (!(w > 0) || !Number.isFinite(w)) throw new Error('Invalid wave weight');
        total += w; weightedLog += w * Math.log(w);
      }
      const h = Math.log(total) - weightedLog / total + random() * 1e-8;
      if (h < entropy) { entropy = h; chosen = n; }
    }
    if (chosen < 0) return domains;
    let remaining = domains[chosen];
    while (remaining) {
      if (++decisions > budget) throw new Error('Neighbourhood wave decision budget exhausted');
      let total = 0;
      for (let i = 0; i < sizes[chosen]; i++) if (remaining & (1 << i)) total += weights[chosen]?.[i] ?? 1;
      let roll = random() * total, selected = -1;
      for (let i = 0; i < sizes[chosen]; i++) if (remaining & (1 << i)) {
        selected = i; roll -= weights[chosen]?.[i] ?? 1;
        if (roll < 0) break;
      }
      const bit = 1 << selected;
      remaining &= ~bit;
      const trial = domains.slice(); trial[chosen] = bit;
      if (propagate(trial, [chosen])) {
        const result = search(trial);
        if (result) return result;
      }
      backtracks++;
    }
    return undefined;
  }
  const domains = sizes.map(n => 2 ** n - 1);
  if (!propagate(domains, sizes.map((_, i) => i))) throw new Error('Contradictory neighbourhood wave');
  const solved = search(domains);
  if (!solved) throw new Error('Contradictory neighbourhood wave');
  return { choices: solved.map(mask => 31 - Math.clz32(mask)), decisions, backtracks, propagations };
}
