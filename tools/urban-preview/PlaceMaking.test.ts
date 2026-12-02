import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { generateCity, key, roadAt, publicSpaceRole, type CityAsset } from './CityGenerator.js';
import { ruralRoadHalfWidth } from './UrbanGroundGeometry.js';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));

test('public spaces have distinct purposes and use independent source furniture', () => {
  const furnished = new Set<string>();
  let picnics = 0;
  for (const players of [4,8,12,16]) for (const seed of [1,7,42]) {
    const p = generateCity(seed,players,catalog);
    assert(p.objects.filter(o => o.asset === 'urban-court-picnic-table').length <= 4);
    for (const tree of [...p.trees, ...p.objects.filter(o => o.asset.startsWith('urban-park-tree-'))])
      assert(!p.civicAprons.some(([l,t,r,b]) => tree.u>=l && tree.u<r && tree.v>=t && tree.v<b), 'Trees need soil/snow, not trunks emerging through plaza paving');
    for (const z of p.subBlocks.filter(z => z.use === 'park')) {
      const role = publicSpaceRole(p,z);
      for (const o of p.objects.filter(o => o.access && o.u>=z.left && o.u<z.right && o.v>=z.top && o.v<z.bottom)) {
        assert(role === 'play' ? /playground|playcorner/.test(o.asset) : role === 'garden' ? /picnic/.test(o.asset) : /fountain|monument/.test(o.asset));
        furnished.add(role);
        if (role === 'square') assert(p.civicAprons.some(([l,t,r,b]) =>
          l>=z.left && t>=z.top && r<=z.right && b<=z.bottom &&
          l<=o.u && t<=o.v && r>=o.u+o.width && b>=o.v+o.height &&
          (r-l)*(b-t)<=(o.width+2)*(o.height+2)), 'Public square paving must be a bounded pocket around its actual focal object');
        if (o.asset === 'urban-court-picnic-table') picnics++;
      }
    }
  }
  assert.deepEqual([...furnished].sort(), ['garden','play','square']);
  assert(picnics > 0, 'New source art must actually appear in generated gardens');
});

test('parks have interior destinations without mandatory edge-to-edge crosses', () => {
  let checked = 0;
  for (const players of [4,8,12,16]) for (const seed of [1,7,42]) {
    const p = generateCity(seed,players,catalog), walks = new Set(p.walkways.map(a => key(...a)));
    for (const z of p.subBlocks.filter(z => z.use === 'park' && z.right-z.left >= 4 && z.bottom-z.top >= 4)) {
      assert(p.walkways.some(([u,v]) => u>z.left && u<z.right-1 && v>z.top && v<z.bottom-1), 'Every larger park needs an interior destination');
      const midU=Math.floor((z.left+z.right)/2), midV=Math.floor((z.top+z.bottom)/2);
      const fullCross = Array.from({length:z.right-z.left},(_,i)=>walks.has(key(z.left+i,midV))).every(Boolean) &&
        Array.from({length:z.bottom-z.top},(_,i)=>walks.has(key(midU,z.top+i))).every(Boolean);
      assert(!fullCross, 'Do not stamp the same full cross into every park');
      checked++;
    }
  }
  assert(checked > 10);
});

test('loose rural yard details belong beside a building and connected access', () => {
  let checked = 0;
  for (const players of [4,8,12,16]) for (const seed of [1,7,42]) {
    const p = generateCity(seed,players,catalog), walks = new Set(p.walkways.map(a => key(...a)));
    for (const o of p.objects.filter(o => catalog.find(a => a.id === o.asset)?.category === 'yard-prop')) {
      assert(p.ruralCompounds?.some(c => c.members.includes(p.objects.indexOf(o))) ||
        p.objects.some(b => b.entrance && Math.max(b.u-o.u,0,o.u-(b.u+b.width-1)) + Math.max(b.v-o.v,0,o.v-(b.v+b.height-1)) === 1));
      assert([[o.u-1,o.v],[o.u+1,o.v],[o.u,o.v-1],[o.u,o.v+1]].some(([u,v]) => walks.has(key(u,v)) || roadAt(p,u,v)));
      checked++;
    }
  }
  assert(checked > 0, 'Yard details remain usable, not removed to satisfy the check');
});

test('paired banks retain distinct facade arrangements', () => {
  for (const seed of [1,7,42]) {
    const p=generateCity(seed,8,catalog);
    const upper=p.objects.filter(o => o.entrance && o.district !== 'village' && o.v < p.river);
    const lower=p.objects.filter(o => o.entrance && o.district !== 'village' && o.v > p.river);
    const duplicates=upper.filter(o => lower.some(b => b.asset===o.asset && b.u===o.u && b.v===2*p.river-o.v-o.height+1));
    assert(duplicates.length < upper.length / 2, 'Comparable land use must not replay a mirrored building assembly');
  }
});

test('monumental institutions have caps while paired economic banks remain intact', () => {
  for (const players of [4,8,12,16]) for (const seed of [1,7,42]) {
    const p=generateCity(seed,players,catalog);
    for (const a of catalog.filter(a => a.id.startsWith('soviet-civic-') && !a.civicRole && !/bridge-keeper|service-station/.test(a.id)))
      assert(p.objects.filter(o=>o.asset===a.id).length <= (/government|columned/.test(a.id)?1:2));
    const banks=p.objects.filter(o=>o.asset==='soviet-district-bank');
    assert.equal(banks.filter(o=>o.v<p.river).length,banks.filter(o=>o.v>p.river).length);
    for (const z of p.subBlocks.filter(z=>z.use==='civic'))
      assert(p.objects.some(o=>o.entrance && o.u>=z.left && o.u<z.right && o.v>=z.top && o.v<z.bottom), 'Unused institutional slots become gardens');
  }
});

test('rural compounds share varied short court branches, not frontage rows', () => {
  let paired=0;
  const arrangements = new Set<string>();
  const setbacks = new Set<number>();
  for (const players of [2,4,8,12,16]) for (const seed of [1,7,42]) {
    const p=generateCity(seed,players,catalog), walks=new Set(p.walkways.map(a=>key(...a)));
    assert(p.ruralCompounds?.length);
    for(const c of p.ruralCompounds!) {
      const b=p.blocks[c.blockIndex], [u,v]=c.court;
      assert.equal(b.district,'village');
      setbacks.add(b.bottom-v);
      const buildings=c.members.map(i=>p.objects[i]).filter(o=>o.entrance);
      assert.equal(buildings.length,2,'A homestead requires both house and outbuilding; failed compounds roll back');
      if(buildings.length>=2) {
        paired++;
        arrangements.add(JSON.stringify(buildings.map(o=>[o.entrance![0]-u,o.entrance![1]-v])));
        assert(buildings.every(o=>Math.abs(o.entrance![0]-u)+Math.abs(o.entrance![1]-v)<=4));
      }
      for(const o of buildings) assert(walks.has(key(...o.entrance!)));
      for(const i of c.members) {
        const o=p.objects[i];
        assert(o.u>=b.left && o.v>=b.top && o.u+o.width<=b.right && o.v+o.height<=b.bottom);
        assert(p.starts.every(([x,y])=>Math.abs(o.u-x)>4 || Math.abs(o.v-y)>4));
      }
    }
  }
  assert(paired>20, 'Real house/outbuilding groups must exist across sizes');
  assert(setbacks.size>=3,'Compound depth must vary, not repeat a fixed setback row');
  assert(arrangements.size>=5,'Courts need genuinely different branch layouts, not one repeated T template');
});

test('rural road shoulders stay bounded and continuous across cell boundaries', () => {
  const widths = new Set<number>();
  for (let u=-5;u<50;u+=.125) {
    const w=ruralRoadHalfWidth(42,u,17); widths.add(w);
    assert(w >= .23 && w <= .35);
    assert(Math.abs(w-ruralRoadHalfWidth(42,u+1e-6,17)) < 1e-5);
  }
  assert(widths.size > 100);
});
