// Development-only reproducible sweep; never used by the bounded game runtime.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { generateCity, validateCity, residentialIncomeAssets, buildingOverlapsCarriageway, type CityAsset } from './CityGenerator.js';
const [countArg = '128', firstArg = '0', playersArg = 'all', output = '../../../.tmp/urban-loop/sweep.json'] = process.argv.slice(2);
const count = Number(countArg), first = Number(firstArg);
if (!Number.isInteger(count) || count < 1 || count > 4096 || !Number.isInteger(first) || first < 0) throw new Error('Invalid sweep bounds');
const players = playersArg === 'all' ? Array.from({length: 15}, (_, i) => i + 2) : playersArg.split(',').map(Number);
if (players.some(p => !Number.isInteger(p) || p < 2 || p > 16)) throw new Error('Invalid player counts');
const bytes = readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url));
const catalog: CityAsset[] = JSON.parse(bytes.toString());
const assets=new Map(catalog.map(a=>[a.id,a]));
const failures: {players: number; seed: number; error: string}[] = [];
let passed = 0;
for (const n of players) for (let i = first; i < first + count; i++) {
  const seed = Math.imul(i, 2654435761) >>> 0;
  try {
    const plan = generateCity(seed, n, catalog);
    validateCity(plan);
    for(const o of plan.objects) if(o.entrance && buildingOverlapsCarriageway(plan,assets.get(o.asset)!,o))
      throw new Error('Visible building support overlaps carriageway: '+o.asset);
    if (plan.objects.some(o => catalog.find(a => a.id === o.asset)?.runtimeExclusionReason)) throw new Error('Excluded art placed');
    if(plan.objects.filter(o=>o.asset==='soviet-district-bank').length!==n ||
      plan.objects.filter(o=>residentialIncomeAssets.includes(o.asset)).length!==n) throw new Error('Per-player bank/commerce quota lost');
    for(let side=0;side<2;side++) {
      const count=Math.max(2,side===0?Math.ceil(n/2):Math.floor(n/2));
      for (const [i,ids] of [['soviet-oil-pumpjack', 'soviet-oil-pumpjack-yard'], ['soviet-compact-refinery', 'soviet-refinery-powerhouse', 'urban-refinery-plant']].entries())
        if (plan.objects.filter(o => ids.includes(o.asset) && +(o.v>=plan.river)===side).length !== (i===0?Math.ceil(count/2):Math.floor(count/2))) throw new Error('Industrial quota lost');
    }
    passed++;
  } catch (error) { failures.push({players: n, seed, error: String(error)}); }
}
writeFileSync(output, JSON.stringify({catalogSha256: createHash('sha256').update(bytes).digest('hex'), first, count, players, passed, failures}, null, 2) + '\n');
console.log(`${passed} passed, ${failures.length} failed; ${output}`);
process.exitCode = failures.length ? 1 : 0;
