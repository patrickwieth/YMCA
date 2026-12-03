import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { unzipSync } from 'fflate';
import { waterAt, urbanAt, urbanRiverReach, cityPoint, type CityPlan } from './CityGenerator.js';
import { groundLayerDepth } from './UrbanGroundGeometry.js';
import { withSpriteMetadata } from './SpriteMetadata.js';
const root = new URL('../../', import.meta.url);
const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
for (const [players, seedHex] of [[8, '00000001'], [12, '0000002a']] as const) {
  test(`native generated ${players}P package: slots, true water, resources and public isolation`, async () => {
    const files = unzipSync(await readFile(new URL(`mods/ca/maps/urban-generated-${players}-${seedHex}.oramap`, root)));
    const plan: CityPlan = JSON.parse(decode(files['urban-plan.json']));
    const yaml = decode(files['map.yaml']), rules = decode(files['urban-rules.yaml']);
    const preview = await sharp(files['map.png']).metadata();
    assert.deepEqual([preview.width, preview.height], [2 * (plan.size + 4) - 1, plan.size * 2 + 12], 'Minimap must match playable isometric bounds for spawn overlays');
    assert.notDeepEqual(files['map.png'], new Uint8Array(await readFile(new URL('mods/ca/bits/misc/map preview/Urban Warfare.png', root))), 'Map-type artwork is not the actual map preview');
    assert.equal((yaml.match(/Playable: True/g) ?? []).length, players);
    assert.equal((yaml.match(/LockTeam: True/g) ?? []).length, players);
    assert.equal((yaml.match(/LockSpawn: True/g) ?? []).length, players);
    assert(!yaml.includes('Owner: Multi'), 'Closed slots must not receive preplaced armies');
    assert(!rules.includes('PlateauMovementProbe:'));
    assert(!rules.includes('TerrainSoakProbe:'));
    assert(!rules.includes('TerrainNetworkProbe:'));
    assert(rules.includes('UrbanSaveMapRetention:'));
    assert(!rules.includes('ExitAfterComplete:'));
    assert(!rules.includes('CorridorCells:'));
    assert(!files['urban-access-probes.json']);
    assert(!yaml.includes('urban.generated.alley-probe.'), 'Alley movement fixtures must never enter public play');
    assert(rules.includes('ScreenshotTicks: 0'));
    assert(rules.includes('LoadGarrisonerBotModuleCA@URBAN:'));
    assert(rules.includes('UseUrbanIncomeBuildings: true'));
    assert(rules.includes('OwnerChangedAffectsGarrisoners: false'));
    const incomeRules=[...rules.matchAll(/^URBAN\.GENERATED\.OBJECT\.\d+:\n(?:\t[^\n]*\n)*/gm)].map(m=>m[0]).filter(r=>r.includes('\tUrbanIncomeBuilding:'));
    assert(incomeRules.length>0);
    for(const body of incomeRules) {
      assert(!body.includes('URBAN-CIVILIAN-GARRISON') && !body.includes('AttackOpenTopped:') && !body.includes('AutoTarget:'), 'Income interiors must never inherit outward garrison fire');
      assert(body.includes('CombatMilliseconds: 4000'));
      if(body.includes('Income: 10\n')) assert(body.includes('Capacity: 4\n'));
    }
    assert(incomeRules.some(r=>r.includes('Income: 10\n')), 'Residential income is actor-bound, not merely catalogued');
    const buildingRules = rules.match(/^URBAN\.GENERATED\.OBJECT\.\d+:\n(?:\t[^\n]*\n)*/gm) ?? [];
    const names:Record<string,string> = JSON.parse(await readFile(new URL('art-source/urban-warfare/building-names.json',root),'utf8'));
    let houses = 0;
    for (const block of buildingRules) {
      if(block.includes('UrbanBuildingDetails:')) {
        const name=block.match(/\t\tName: ([^\n]+)/)?.[1];
        assert(name && Object.values(names).includes(name), 'Civilian tooltips must use reviewed English names');
        assert(!/soviet|urban|winter|-[a-g]$/i.test(name));
      }
      if (block.includes('UrbanIncomeBuilding:')) {
        assert(!block.includes('Inherits@URBAN-GARRISON:'), 'Income interiors must never fire outward');
      } else if (block.includes('UrbanBuildingDetails:') && !block.includes('Kind: Fire Station') && !block.includes('Kind: Police Station')) {
        assert(block.includes('Inherits@URBAN-GARRISON:'));
        houses++;
      }
    }
    assert(houses > 20);
    assert(rules.includes('BaseActor: mcv.soviet'));
    assert.equal(plan.services.filter(site => site.role === 'fire').length, players === 8 ? 1 : 2);
    assert(rules.includes('Kind: Fire Station'));
    assert.equal(plan.services.filter(site => site.role === 'police').length, players === 8 ? 1 : 2);
    assert.deepEqual(plan.missingServiceArt, []);
    assert(rules.includes('Kind: Police Station'));
    assert(!yaml.includes('urban.generated.service-probe.'), 'Vehicle access probes must stay in the hidden diagnostic package');
    const bin = Buffer.from(files['map.bin']);
    const width = bin.readUInt16LE(1), height = bin.readUInt16LE(3), count = width * height;
    const floorSequences = [...decode(files['urban-sequences.yaml']).matchAll(/^urban\.generated\.floor\.\d+:\n((?:\t.*\n)+)/gm)];
    assert(floorSequences.length > 0);
    for (const [, sequence] of floorSequences)
      assert.equal(Number(sequence.match(/ZOffset: (-?\d+)/)?.[1]), groundLayerDepth(width, height), 'Water/ground chunks must never occlude quay faces');
    // Resolve the actual placed ground sprites, not only the source texture.
    const chunks: { left: number; top: number; width: number; height: number; pixels: Buffer }[] = [];
    for (const actor of yaml.matchAll(/\tActor\d+: (urban\.generated\.floor\.\d+)\n\t\tOwner: Neutral\n\t\tLocation: (-?\d+),(-?\d+)/g)) {
      const sequence = floorSequences.find(m => m[0].startsWith(actor[1] + ':'))![1];
      const filename = sequence.match(/Filename: (.+)/)![1];
      const offset = sequence.match(/Offset: ([^\n]+)/)![1].split(',').map(Number);
      const image = await sharp(files[filename]).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const a = Number(actor[2]), b = Number(actor[3]);
      const mu = Math.floor((a - b) / 2), mv = a + b;
      chunks.push({ left: mu * 128 + (mv % 2) * 64 + offset[0] - image.info.width / 2,
        top: mv * 32 + offset[1] - image.info.height / 2, width: image.info.width, height: image.info.height, pixels: image.data });
    }
    assert(chunks.length > 0);
    const floorOpaque = (u:number,v:number) => {
      const [x,y]=cityPoint(plan,u,v), cx=x+plan.size/2+8, cy=y-plan.size/2;
      const px=Math.floor((cx-cy)*64), py=Math.floor((cx+cy)*32);
      return chunks.some(c => px>=c.left && px<c.left+c.width && py>=c.top && py<c.top+c.height &&
        c.pixels[((py-c.top)*c.width+px-c.left)*4+3]===255);
    };
    if (players===8) {
      assert(plan.civicAprons.some(([l,t,r,b])=>l===36 && t===31 && r===38 && b===33), 'Native bank-plaza regression fixture');
      const rim=Array.from({length:57},(_,i)=>floorOpaque(37.4,30.6+i/32));
      assert(rim.some(Boolean) && rim.some(v=>!v), 'Snow contour must visibly vary within a small plaza, not merely along a whole city');
      assert(Array.from({length:57},(_,i)=>floorOpaque(37.15,30.8+i/40)).every(Boolean), 'Keep the plaza interior intact');
    }
    for(let u=plan.riverReach[0]+3;u<plan.riverReach[1]-3;u++)
      for(const side of [-1,1]) for(const distance of [1.7,2])
        assert(floorOpaque(u,plan.river+side*distance), 'Quay water-facing edge and central walking strip remain opaque');
    for(let u=plan.riverReach[0]+3;u<plan.riverReach[1]-3;u++) for(const side of [-1,1])
      if(plan.streets.some(s=>s.axis==='u' && s.fixed===plan.river+side*3 && u>=s.start+1 && u<=s.end-1))
        for(const distance of [2.45,2.55])
          assert(floorOpaque(u,plan.river+side*distance), 'No artificial snow seam on either side of the quay/road join');
    let clearLanes=0, snowOutside=0;
    for (const street of plan.streets) for (let t=Math.ceil(street.start)+1;t<street.end;t++) {
      const u=street.axis==='u'?t:street.fixed, v=street.axis==='u'?street.fixed:t;
      if (!urbanAt(plan,u,v) || Math.abs(v-plan.river)<4) continue;
      for (const side of (street.tier==='arterial' ? [-.4,-.2,0,.2,.4] : [-.2,0,.2])) {
        assert(floorOpaque(u+(street.axis==='v'?side:0),v+(street.axis==='u'?side:0)), 'Snow must not cut the carriageway');
        clearLanes++;
      }
      for (const side of [-.72,.72]) {
        const pu=u+(street.axis==='v'?side:0), pv=v+(street.axis==='u'?side:0);
        const cu=Math.round(pu),cv=Math.round(pv);
        if (!urbanAt(plan,pu,pv) || Math.abs(pv-plan.river)<4) continue;
        if (plan.streets.some(s => {
          const cross=s.axis==='u'?pv-s.fixed:pu-s.fixed;
          const along=s.axis==='u'?pu:pv;
          const end=Math.max(0,s.start-along,along-s.end);
          return Math.hypot(cross,end)<.65;
        })) continue;
        if (plan.blocks.some(b => b.district==='industrial' && cu>=b.left && cu<b.right && cv>=b.top && cv<b.bottom) ||
          plan.civicAprons.some(([l,t,r,b]) => cu>=l && cu<r && cv>=t && cv<b) ||
          plan.objects.some(o => o.entrance && cu>=o.u && cu<o.u+o.width && cv>=o.v && cv<o.v+o.height) ||
          plan.walkways.some(([x,y])=>x===cu && y===cv)) continue;
        assert(!floorOpaque(pu,pv), `Paving must not bulge into street-side snow at ${pu},${pv}`);
        snowOutside++;
      }
    }
    assert(clearLanes>20 && snowOutside>5, 'Exercise real road strips and their snowy surroundings');
    for (const [l,t,r,b] of plan.civicAprons) for (let u=l;u<r;u++) for (let v=t;v<b;v++) {
      const [x,y] = cityPoint(plan,u,v), cx=x+plan.size/2+8, cy=y-plan.size/2;
      const mu=Math.floor((cx-cy)/2), mv=cx+cy;
      for (const [dx,dy] of [[0,0],[-48,0],[48,0],[0,-24],[0,24],[-24,-8],[24,8]]) {
        const su=u+(plan.reflected ? -dx : dx)/128+dy/64;
        const sv=v+(plan.reflected ? dx : -dx)/128+dy/64;
        // A narrow snowy perimeter is intentional; the actual apron interior
        // must stay opaque. Check against the whole formal-apron union.
        if (!plan.civicAprons.some(([al,at,ar,ab]) => su>=al-.25 && su<=ar-.75 && sv>=at-.25 && sv<=ab-.75)) continue;
        const px=mu*128+(mv%2)*64+dx, py=mv*32+dy;
        assert(chunks.some(c => px>=c.left && px<c.left+c.width && py>=c.top && py<c.top+c.height &&
          c.pixels[((py-c.top)*c.width+px-c.left)*4+3] === 255), `Missing opaque ground (paving or settled snow) at forecourt ${u},${v}, sample ${dx},${dy}`);
      }
    }
    // Empty residential ground and the shoulders of narrow paths must expose
    // real terrain, not fragments of a snow-masked, block-wide paving layer.
    let winterShoulders = 0;
    for (const block of plan.blocks.filter(b => b.district === 'residential'))
      for (let u=block.left+1;u<block.right-1;u++) for (let v=block.top+1;v<block.bottom-1;v++) {
        if (Math.abs(v-plan.river)<4 || plan.streets.some(s => s.axis === 'u' ? Math.abs(v-s.fixed)<2 && u>=s.start-1 && u<=s.end+1 : Math.abs(u-s.fixed)<2 && v>=s.start-1 && v<=s.end+1)) continue;
        if (plan.civicAprons.some(([l,t,r,b]) => u>=l-1 && u<=r && v>=t-1 && v<=b)) continue;
        if (plan.objects.some(o => o.entrance && u>=o.u-1 && u<=o.u+o.width && v>=o.v-1 && v<=o.v+o.height)) continue;
        const [x,y]=cityPoint(plan,u,v), cx=x+plan.size/2+8, cy=y-plan.size/2;
        const mu=Math.floor((cx-cy)/2), mv=cx+cy;
        const px=mu*128+(mv%2)*64, py=mv*32+16;
        assert(!chunks.some(c => px>=c.left && px<c.left+c.width && py>=c.top && py<c.top+c.height &&
          c.pixels[((py-c.top)*c.width+px-c.left)*4+3] !== 0), `Detached residential paving at ${u},${v}`);
        winterShoulders++;
      }
    assert(winterShoulders>0, 'Regression must inspect actual residential path shoulders');
    const [riverLeft, riverRight] = urbanRiverReach(plan);
    assert.equal((yaml.match(/: urban\.generated\.quay\./g) ?? []).length, ((riverRight - riverLeft) * 2 - plan.crossings.length * 2) * 2, 'Both city banks must be edged, interrupted only at bridge mouths');
    for (let mu = 0; mu < width; mu++) for (let mv = 0; mv < height; mv++) {
      const [u, v] = cityPoint(plan, Math.ceil(mv / 2) + mu - (plan.size / 2 + 8), Math.floor(mv / 2) - mu + plan.size / 2);
      assert.equal(bin.readUInt16LE(17 + (mu * height + mv) * 3) === 4501, waterAt(plan, u, v), 'Actual native water must follow the curved river, including beyond the city');
    }
    let resources = 0;
    for (let i = 0; i < count; i++) if (bin[17 + count * 4 + i * 2]) resources++;
    assert.equal(resources, players * 25);
    for (const u of plan.crossings) for (let v = plan.river - 1; v <= plan.river + 1; v++) {
      const [x, y] = cityPoint(plan, u, v);
      const cx = x + plan.size / 2 + 8, cy = y - plan.size / 2;
      const index = Math.floor((cx - cy) / 2) * height + cx + cy;
      assert.equal(bin.readUInt16LE(17 + index * 3), 4501);
    }
    const bridgeCut = await readFile(new URL('art-source/urban-warfare/cutouts/urban-stone-road-bridge.png', root));
    assert.deepEqual(await sharp(files['urban/bridge.png']).ensureAlpha().raw().toBuffer(), await (plan.reflected ? sharp(bridgeCut).flop() : sharp(bridgeCut)).ensureAlpha().raw().toBuffer());
    assert(rules.includes(`Dimensions: ${plan.reflected ? '3,1' : '1,3'}\n\t\tFootprint: ${plan.reflected ? '===' : '= = ='}`));
    assert(yaml.startsWith(`# Urban recipe fingerprint: ${createHash('sha256').update(files['urban-provenance.json']).digest('hex')}\n`), 'Art/code changes must participate in the engine UID, not only JSON metadata');
    const provenance = JSON.parse(decode(files['urban-provenance.json']));
    for (const [path, expected] of Object.entries(provenance.sources)) {
      assert.equal(createHash('sha256').update(await readFile(new URL(path, root))).digest('hex'), expected, `Changed dependency: ${path}`);
    }
    const catalog = JSON.parse(await readFile(new URL('art-source/urban-warfare/cutout-catalog.json', root), 'utf8'));
    const variants = new Map<string, typeof plan.objects[number]>();
    for (const object of plan.objects) variants.set(`${object.asset}:${object.mirrored}:${object.width}:${object.height}`, object);
    let i = 0;
    for (const object of variants.values()) {
      const cut = catalog.find((a: { id: string }) => a.id === object.asset);
      const original = await readFile(new URL(cut.output, root));
      const mirrored = object.mirrored !== (plan.reflected && (!!object.entrance || cut.category.startsWith('courtyard') || cut.category === 'river-prop' || cut.category === 'service-vehicle' || cut.category === 'park-furniture'));
      const expected = await (mirrored ? sharp(original).flop() : sharp(original)).ensureAlpha().raw().toBuffer();
      const actual = await sharp(files[`urban/urban.generated.object.${i++}.png`]).ensureAlpha().raw().toBuffer();
      assert.deepEqual(actual, expected, `${object.asset}: native pixels must survive reflection exactly`);
      assert(!cut.runtimeExclusionReason, 'Rejected camera perspectives must not be placed');
      const sequence = decode(files['urban-sequences.yaml']).split(`urban.generated.object.${i - 1}:\n`)[1]?.split(/^\S/m)[0];
      assert.equal(Number(sequence?.match(/Scale: ([\d.]+)/)?.[1]), cut.category === 'service-vehicle' ? .5 : 1,
        'Scale vehicles at render time without altering approved source pixels or building scale');
      if (object.waterDecoration) {
        const block = rules.split(`URBAN.GENERATED.OBJECT.${i - 1}:\n`)[1]?.split(/^\S/m)[0];
        assert(block?.includes('OccupiesSpace: false'));
        assert(!block?.includes('Building:') && !block?.includes('Health:'), 'Decorative boats must not become naval blockers or objectives');
      }
    }
  });
}
test('logical water uses a snow backing at low zoom while visible water and shared markers stay unchanged', async () => {
  const original = await sharp(await readFile(new URL('mods/ca/bits/terrain/rubberduck/water_marker_v01.png', root))).ensureAlpha().raw().toBuffer();
  const prepared = await sharp(await readFile(new URL('mods/ca/bits/terrain/rubberduck/urban_water_base.png', root))).ensureAlpha().raw().toBuffer();
  const snow=await sharp(await readFile(new URL('art-source/urban-warfare/road-core/snow-from-sand.png',root))).extract({left:0,top:0,width:128,height:64}).ensureAlpha().raw().toBuffer();
  assert.deepEqual(prepared,snow,'No contrasting logical diamond may leak around the continuous river silhouette');
  let overhang=0;
  for(let y=0;y<64;y++) for(let x=0;x<128;x++)
    if(Math.abs((x+.5-64)/64)+Math.abs((y+.5-32)/32)>=1 && original[(y*128+x)*4+3]) overhang++;
  assert.equal(overhang,314,'Shared marker must not be trimmed or replaced');
  const kit=unzipSync(await readFile(new URL('OpenRA.Mods.CA/MapGeneration/UrbanRuntime/kit.zip',root)));
  const visible=await sharp(await readFile(new URL('mods/ca/bits/terrain/rubberduck/water_v01.png',root))).extract({left:320,top:160,width:128,height:64}).ensureAlpha().raw().toBuffer();
  assert.deepEqual(Buffer.from(kit['samples/water.rgba']),visible,'The visible river must retain its original water pixels');
  const terrain = await readFile(new URL('mods/ca/tilesets/rubberduck-temperate.yaml', root), 'utf8');
  assert.match(terrain, /Template@4501:[\s\S]*?Images: bits\/terrain\/rubberduck\/urban_water_base\.png[\s\S]*?0: Water/);
  assert.match(terrain, /Template@1050:[\s\S]*?Images: bits\/terrain\/rubberduck\/water_marker_v01\.png/);
});

test('all civilian building variants have reviewed English display names', async () => {
  const catalog=JSON.parse(await readFile(new URL('art-source/urban-warfare/cutout-catalog.json',root),'utf8'));
  const names:Record<string,string>=JSON.parse(await readFile(new URL('art-source/urban-warfare/building-names.json',root),'utf8'));
  for(const a of catalog.filter((a:{category:string})=>['building','building-group'].includes(a.category))) {
    assert(names[a.id],a.id);
    assert.match(names[a.id],/^[A-Z][A-Za-z' -]*$/);
    assert(!/soviet|urban|winter|-[a-g]$/i.test(names[a.id]),a.id);
  }
  assert.equal(names['soviet-civic-government-hall'],'Town Hall');
  assert.equal(names['soviet-civic-fire-station-b'],'Fire Station');
  assert.equal(names['soviet-district-bank'],'Bank');
});

test('snow metadata preserves image data and can be applied idempotently', async () => {
  const source = await readFile(new URL('art-source/urban-warfare/road-core/snow-from-sand.png', root));
  const prepared = withSpriteMetadata(source, { FrameSize: '128,64', FrameAmount: '16' });
  assert.deepEqual(withSpriteMetadata(prepared, { FrameSize: '128,64', FrameAmount: '16' }), prepared);
  assert.deepEqual(await sharp(prepared).raw().toBuffer(), await sharp(source).raw().toBuffer());
  assert(prepared.includes(Buffer.from('FrameSize\0' + '128,64')));
  assert.deepEqual(await readFile(new URL('mods/ca/bits/terrain/rubberduck/urban_snow_base.png', root)), prepared);
});
