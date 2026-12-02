import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateCity, validateCity, cells, type CityAsset } from './CityGenerator.js';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));

test('every emergency station has two matching parked vehicles beside an unobstructed exit', () => {
  for (let players = 2; players <= 16; players++) for (const seed of [0, 1, 7, 42, 0xffffffff]) {
    const plan = generateCity(seed, players, catalog);
    validateCity(plan);
    const assigned = new Set<number>();
    for (const site of plan.services) {
      assert.equal(site.parking?.length, 2);
      assert.equal(site.vehicleObjectIndices?.length, 2);
      const station = plan.objects[site.objectIndex], art = catalog.find(a => a.id === station.asset)!;
      const facesU = art.frontage === 'u' ? !station.mirrored : station.mirrored;
      const zone = plan.subBlocks.find(z => z.use === 'civic' && station.u >= z.left && station.u < z.right && station.v >= z.top && station.v < z.bottom)!;
      for (const [slot, index] of site.vehicleObjectIndices!.entries()) {
        assert(!assigned.has(index)); assigned.add(index);
        const o = plan.objects[index], vehicle = catalog.find(a => a.id === o.asset)!;
        assert.equal(vehicle.category, 'service-vehicle');
        assert.equal(vehicle.serviceVehicleRole, site.role);
        assert.equal(vehicle.frontage === 'u' ? !o.mirrored : o.mirrored, facesU);
        assert.deepEqual([o.u, o.v], site.parking![slot]);
        assert(o.u >= zone.left && o.u < zone.right && o.v >= zone.top && o.v < zone.bottom);
        assert([...site.driveway, ...cells(station)].some(([u,v]) => Math.abs(o.u-u)+Math.abs(o.v-v) === 1));
        const other = plan.objects[site.vehicleObjectIndices![1 - slot]];
        assert(Math.abs(other.u - o.u) + Math.abs(other.v - o.v) >= 2, 'Leave visual space between long vehicles');
        assert(![...site.driveway, ...site.roadConnection, ...plan.walkways].some(([u,v]) => u === o.u && v === o.v));
        assert.deepEqual(cells(o), [[o.u, o.v]]);
      }
      assert(site.vehicleObjectIndices!.every(i => !catalog.find(a => a.id === plan.objects[i].asset)!.runtimeExclusionReason), 'Rejected perspectives must not be placed');
      if (site.role === 'police') assert.deepEqual(site.vehicleObjectIndices!.map(i => plan.objects[i].asset).sort(),
        ['urban-service-police-car', 'urban-service-police-minibus']);
    }
    assert.equal(plan.objects.filter(o => catalog.find(a => a.id === o.asset)?.category === 'service-vehicle').length, assigned.size);
  }
});
