import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildingRoadBounds,buildingOverlapsCarriageway,generateCity,validateCity,cells,waterAt,type CityAsset,type CityPlan,type CityObject} from './CityGenerator.js';
const catalog:CityAsset[]=JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json',import.meta.url),'utf8'));

test('all building sources have measured structural clearance, not roof bounding boxes',()=>{
  for(const a of catalog.filter(a=>['building','building-group'].includes(a.category))) {
    assert(a.road_ground_bounds, a.id);
    assert(a.road_ground_bounds.every(Number.isFinite));
    assert(a.road_ground_bounds[2]>a.road_ground_bounds[0] && a.road_ground_bounds[3]>a.road_ground_bounds[1]);
  }
});
test('visible supports may occupy sidewalk but never the driving strip',()=>{
  const asset={id:'fixture',road_ground_bounds:[-.2,-.2,.35,.2]} as CityAsset;
  const object={asset:'fixture',u:9,v:10,width:2,height:2,mirrored:false} as CityObject;
  const plan={streets:[{axis:'v',fixed:10,start:0,end:20,tier:'arterial'}]} as CityPlan;
  assert(buildingOverlapsCarriageway(plan,asset,object),'A legal logical footprint can still leave steps on asphalt');
  asset.road_ground_bounds=[-.2,-.2,.04,.2];
  assert(!buildingOverlapsCarriageway(plan,asset,object),'Support at 9.54 may shorten the sidewalk but clears the driving strip starting at 9.58');
  assert.deepEqual(buildingRoadBounds(asset,{...object,mirrored:true}),[9.3,10.3,9.7,10.54]);
});
test('bounded integer validator matches independent string-key flood fill',()=>{
  for(const players of [4,16]) {
    const p=generateCity(42,players,catalog);
    const blocked=new Set([...p.objects.filter(o=>!o.waterDecoration).flatMap(cells),...p.trees.map(t=>[t.u,t.v])].map(c=>c.join(',')));
    const seen=new Set<string>(), queue:number[][]=[p.starts[0]];
    for(let i=0;i<queue.length;i++) {
      const [u,v]=queue[i],key=u+','+v;
      if(u<0 || v<0 || u>=p.size || v>=p.size || seen.has(key) || blocked.has(key) || (waterAt(p,u,v) && !p.crossings.includes(u))) continue;
      seen.add(key);queue.push([u+1,v],[u-1,v],[u,v+1],[u,v-1]);
    }
    assert.equal(validateCity(p).reachableCells,seen.size);
  }
});
test('both building orientations clear the actual streets across supported map sizes',()=>{
  for(const players of [2,3,4,8,12,16]) for(const seed of [0,1,7,42]) {
    const p=generateCity(seed,players,catalog);
    for(const o of p.objects.filter(o=>o.entrance)) {
      const a=catalog.find(a=>a.id===o.asset)!;
      assert(!buildingOverlapsCarriageway(p,a,o),`${players}P/${seed}: ${o.asset} visible support on road at ${o.u},${o.v}`);
    }
  }
});
