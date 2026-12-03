import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { riverBankWidth, riverBankSnow, quayEndEarth, farmPathDistance, farmPathWidth, snowPixelVisible, cityShoulderSnow, asphaltWear, asphaltRepairAt, ruralRoadFlip, ruralRoadSnowCover, ruralDirtCover, ruralPathSnowCover, industrialSnowEdge, urbanStreetRuns, roadEndProfile, bridgeAbutmentAt, diamondSample, sidewalkSample, groundLayerDepth, winterPatchCover, winterBoundaryCover, doorLinkMask } from './UrbanGroundGeometry.js';
import { generateCity, urbanAt, waterAt, cityPoint, type CityAsset } from './CityGenerator.js';
import { readFileSync } from 'node:fs';
const catalog: CityAsset[] = JSON.parse(readFileSync(new URL('../../art-source/urban-warfare/cutout-catalog.json', import.meta.url), 'utf8'));

test('street ends taper continuously into dirt, with no sidewalk across the carriageway', () => {
  const blocks=[{left:10,right:20,top:10,bottom:20,district:'residential'}];
  for(const axis of ['u','v']) {
    const runs=urbanStreetRuns({blocks,river:50,riverReach:[30,40]},{axis,fixed:9});
    assert.deepEqual(runs,[[8.5,20.5]]);
    for(const half of [.29,.42]) {
      assert.deepEqual(roadEndProfile(runs,15,half),[half,.62]);
      let previous=.62;
      for(let d=0;d<=1.1;d+=.01) {
        const [core,rim]=roadEndProfile(runs,20.5+d,half);
        assert(core>=0 && core<=half && rim>=core && rim<=previous+1e-10);
        if(d>=.5) assert.equal(core,rim,'Sidewalks end before the asphalt tongue');
        previous=rim;
      }
      assert.deepEqual(roadEndProfile(runs,22.2,half),[0,0]);
    }
  }
});

test('sidewalk cuts stay inside the walking surface, never the repeated damaged lip', () => {
  for(const seed of [0,1,42,3189639203]) for(const alongU of [false,true])
    for(let gx=-512;gx<512;gx+=7) for(let gy=-256;gy<256;gy+=11) {
      const [x,y]=sidewalkSample(seed,gx,gy,alongU);
      assert(Number.isInteger(x) && Number.isInteger(y), 'Native pixels only');
      const u=(x-100+2*(y-38))/2, v=(-(x-100)+2*(y-38))/2;
      assert(u>=8 && u<=152 && v>=2 && v<=22, 'Exclude curb, drain, vertical wall and background');
    }
});

test('sidewalk panels retain contiguous native source cuts in both road directions', () => {
  for(const alongU of [false,true]) for(let i=0;i<60;i++) {
    const [x,y]=sidewalkSample(42,alongU?i*2:-i*2,i,alongU);
    const [nx,ny]=sidewalkSample(42,alongU?i*2+2:-i*2-2,i+1,alongU);
    assert.equal(Math.abs(nx-x),2);
    assert.equal(Math.abs(ny-y),1, 'No stretched pixels or per-pixel random texture selection');
  }
});

test('rendered sidewalk material no longer repeats the same scar every cell', async () => {
  const source=await sharp(readFileSync(new URL('../../mods/ca/bits/misc/buildings/__Isometric_pixel_ar...-896650355-0.png',import.meta.url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(const alongU of [false,true]) {
    const signatures:string[]=[];
    for(let cell=0;cell<32;cell++) {
      const pixels:number[]=[];
      for(const cross of [4,8,12]) for(let t=0;t<64;t+=2) {
        const a=alongU?cell*64+t:cross, b=alongU?cross:cell*64+t;
        const [x,y]=sidewalkSample(42,a-b,(a+b)/2,alongU);
        const offset=(y*source.info.width+x)*4;
        pixels.push(...source.data.subarray(offset,offset+4));
      }
      signatures.push(pixels.join(','));
    }
    assert(new Set(signatures).size>12, 'Compare actual source RGBA, not just changing coordinates');
    assert(signatures.slice(1).filter((s,i)=>s===signatures[i]).length<3, 'No adjacent cell-period stamping');
  }
});

test('hardscape snow rims are continuous, narrow and do not repeat per cell', () => {
  const profiles = new Set<string>();
  for (let cell=0;cell<40;cell++) {
    const profile: number[]=[];
    for (let i=0;i<16;i++) {
      const u=cell+i/16, v=17.37;
      assert.equal(cityShoulderSnow(42,u,v,0),1, 'Real snow joins every exposed outer edge');
      assert.equal(cityShoulderSnow(42,u,v,.22),0, 'Drifts cannot consume the full sidewalk or apron');
      profile.push(Math.round(cityShoulderSnow(42,u,v,.12)*255));
    }
    profiles.add(profile.join(','));
    assert(Math.abs(cityShoulderSnow(42,cell-.00001,17.37,.12)-cityShoulderSnow(42,cell+.00001,17.37,.12))<.001,
      'No cell-boundary reset in the snow contour');
  }
  assert(profiles.size>20, 'No repeated tooth/notch stamp');
});

test('farm-path bends round the outside corner without breaking either corridor branch', () => {
  for(const xSign of [-1,1]) for(const ySign of [-1,1]) {
    const distance=(x:number,y:number)=>farmPathDistance(x*xSign,y*ySign,xSign<0,xSign>0,ySign<0,ySign>0);
    assert.equal(distance(.5,0),0); assert.equal(distance(0,.5),0);
    assert(distance(-.1,-.1)>.15,'Remove the drawn-line square outer corner');
    assert(distance(.07,.07)<.02,'Keep a connected rounded centreline');
  }
});
test('natural banks retain a narrow irregular shore and bury only the quay ends', () => {
  const widths=new Set<number>(), paths=new Set<number>();
  for(let u=-8;u<80;u+=.3) {
    const width=riverBankWidth(42,u,32); widths.add(width);
    assert(width>=.75 && width<=1.05);
    assert.equal(riverBankSnow(42,u,32,1.5+width,width),1);
    assert.equal(quayEndEarth(42,u,32,0),true);
    assert.equal(quayEndEarth(42,u,32,2),false,'Preserve the interior quay and bridge approaches');
    const path=farmPathWidth(42,u,32); paths.add(path); assert(path>=.12 && path<=.155);
  }
  assert(widths.size>100); assert(paths.size>100);
});
test('rural snow chooses real terrain or opaque earth, never a translucent snow-colour veil', () => {
  const mixed=new Set<boolean>();
  for(let u=-3;u<8;u+=.037) {
    assert.equal(snowPixelVisible(42,u,.31,0),false);
    assert.equal(snowPixelVisible(42,u,.31,1),true);
    mixed.add(snowPixelVisible(42,u,.31,.5));
    let wasSnow=false;
    for(let cover=0;cover<=1;cover+=.1) {
      const snow=snowPixelVisible(42,u,.31,cover);
      if(wasSnow) assert(snow,'Increasing coverage cannot reveal earth again');
      wasSnow=snow;
    }
  }
  assert.equal(mixed.size,2,'Broken snow tongues, not a uniform translucent film');
});
test('asphalt wear and exterior shoulders vary without clearing the road centre', () => {
  const wear=new Set<boolean>(), repairs=new Set<boolean>(), edge=new Set<number>();
  for(let u=0;u<80;u++) {
    wear.add(asphaltWear(42,u,15)); repairs.add(asphaltRepairAt(42,u+.2,15));
    edge.add(cityShoulderSnow(42,u,15,.15));
    assert.equal(cityShoulderSnow(42,u,15,.5),0);
    assert.equal(cityShoulderSnow(42,u,15,Infinity),0);
  }
  assert.equal(wear.size,2); assert.equal(repairs.size,2); assert(edge.size>10);
});
test('rough road stretches vary without hiding the two wheel tracks or changing source density', () => {
  const variants=new Set<boolean>(), covers=new Set<number>();
  for(let along=-30;along<120;along+=.17) {
    variants.add(ruralRoadFlip(42,along,6));
    const cover=ruralRoadSnowCover(42,along,0); covers.add(cover);
    assert(cover>=0 && cover<=.72);
    assert(ruralRoadSnowCover(42,along,.13)<.2,'Worn wheel lanes must stay visible');
    assert(Math.abs(cover-ruralRoadSnowCover(42,along+1e-8,0))<1e-6);
  }
  assert.equal(variants.size,2);
  assert(covers.size>100,'Snow patterns must not repeat with the original tile period');
});
test('large farm-earth margins have a broad continuous snow transition rather than a cutout rim', () => {
  const patch=[[0,0,2.4,1.8]];
  for(const seed of [1,7,42]) {
    let previous=ruralDirtCover(seed,1.5,.2,patch,[]), transition=0;
    for(let x=1.51;x<3.5;x+=.01) {
      const cover=ruralDirtCover(seed,x,.2,patch,[]);
      assert(Math.abs(cover-previous)<.08,'No sharp opacity jump along the earth margin');
      if(cover>.02 && cover<.2) transition++;
      previous=cover;
    }
    assert(transition>12,'The snow/earth margin must span more than a narrow cutout edge');
    assert.equal(ruralDirtCover(seed,3.5,.2,patch,[]),0);
  }
});
test('rural earth is bounded and world-continuous; unused track tips disappear into snow', () => {
  const track=[[0,0,3,0,.16,.8,0]];
  assert.equal(ruralDirtCover(42,0,0,[],track),.8);
  assert.equal(ruralDirtCover(42,1.5,0,[],track),.4);
  assert.equal(ruralDirtCover(42,3,0,[],track),0);
  assert.equal(ruralDirtCover(42,4,0,[],track),0);
  assert.equal(ruralDirtCover(42,0,3,[],track),0);
  const patches=[[0,0,1.4,1.1],[.6,-.4,.8,.7]];
  for(let u=-3;u<=3;u+=.13) for(let v=-3;v<=3;v+=.17) {
    const cover=ruralDirtCover(42,u,v,patches,track);
    assert(cover>=0 && cover<=1);
    assert(Math.abs(cover-ruralDirtCover(42,u+1e-8,v,patches,track))<1e-5);
    const snow=ruralPathSnowCover(42,u,v); assert(snow>=.08 && snow<=.24,
      'Keep the actual farm approach mostly exposed; only minor trails fade completely');
  }
  assert.equal(ruralDirtCover(42,10,10,patches,track),0);
});
test('farm dirt and fading tracks do not claim player land or create blocking actors', () => {
  let patches=0,tracks=0;
  for(const players of [2,4,8,12,16]) for(const seed of [1,7,42]) {
    const p=generateCity(seed,players,catalog);
    patches+=p.ruralDirtPatches!.length;tracks+=p.ruralTracks!.length;
    for(const a of p.ruralTracks!) for(let i=0;i<=12;i++) {
      const x=Math.round(a[0]+(a[2]-a[0])*i/12), y=Math.round(a[1]+(a[3]-a[1])*i/12);
      assert(!waterAt(p,x,y)); assert(!urbanAt(p,x,y));
      assert(p.starts.every(([u,v])=>Math.abs(u-x)>4 || Math.abs(v-y)>4));
      assert(!p.resources.some(([u,v])=>u===x && v===y));
      assert(!p.objects.some(o=>o.entrance && x>=o.u && x<o.u+o.width && y>=o.v && y<o.v+o.height));
    }
  }
  assert(patches>20 && tracks>20,'Actual layouts must contain rural ground details');
});

test('industrial snow edges omit only the exterior frame, never occupied parcels', () => {
  const blocks = [{left:10,right:16,top:10,bottom:16,district:'industrial'}];
  for (let u=9;u<=16;u++) for (let v=9;v<=16;v++)
    assert.equal(industrialSnowEdge(blocks,u,v), u===9 || u===16 || v===9 || v===16);
  assert(!industrialSnowEdge(blocks,8,12));
  assert(!industrialSnowEdge([...blocks,{left:16,right:20,top:10,bottom:16,district:'residential'}],16,12));
  assert(!industrialSnowEdge([{...blocks[0],district:'village'}],9,12));
  let exterior = 0;
  for (const players of [4,8,12,16]) {
    const p = generateCity(42,players,catalog);
    for (const [u,v] of p.walkways) if (industrialSnowEdge(p.blocks,u,v)) {
      exterior++;
      assert(!p.objects.some(o => u>=o.u && u<o.u+o.width && v>=o.v && v<o.v+o.height));
    }
  }
  assert(exterior>0, 'Actual industrial access loops, not just hypothetical cells, need the snow treatment');
});

test('ground diamond donors use only integer translations, including negative world coordinates', () => {
  for (const [width, height] of [[64, 32], [80, 40]]) {
    for (let gx = -160; gx <= 160; gx++) for (let gy = -80; gy <= 80; gy++) {
      const [x, y] = diamondSample(gx, gy, width, height);
      assert(Number.isInteger(x) && Number.isInteger(y));
      assert(x >= 0 && x < width && y >= 0 && y < height);
      assert(Math.abs((x - width / 2) / (width / 2)) + Math.abs((y - height / 2) / (height / 2)) <= 1);
      assert.deepEqual(diamondSample(gx + width / 2, gy + height / 2, width, height), [x, y]);
    }
  }
});

test('both planned quays and every bridge head are urban, including gaps between building blocks', () => {
  for (const seed of [1, 7, 42]) {
    const plan = generateCity(seed, 12, catalog);
    for (let u = plan.riverReach[0]; u <= plan.riverReach[1]; u++)
      for (const side of [-1, 1]) assert(urbanAt(plan, u, plan.river + side * 2));
    for (const crossing of plan.crossings) for (const side of [-1, 1]) {
      assert(urbanAt(plan, crossing, plan.river + side * 2));
      assert(waterAt(plan, crossing, plan.river + side), 'Bridge still stands over real water');
      const point = cityPoint(plan, crossing, plan.river + side * 1.4);
      const logical = plan.reflected ? [point[1], point[0]] : point;
      assert(bridgeAbutmentAt(plan.river, crossing, logical[0], logical[1]));
    }
  }
});

test('large ground chunks sort below every actor row, not across quay wall faces', () => {
  for (let players = 2; players <= 16; players++) {
    const size = 56 + Math.ceil((players - 2) / 2) * 8;
    const width = size + 8, height = size * 2 + 16;
    // Isometric world depth is 724 units per staggered row. Include a full
    // extra chunk and wall-face extent, rather than testing only its center.
    assert((height + 16) * 724 + groundLayerDepth(width, height) < -4096);
  }
});

test('abutments support only the existing one-wide crossing ends, not open water beside it', () => {
  assert(bridgeAbutmentAt(40, 20, 20.49, 41.3));
  assert(bridgeAbutmentAt(40, 20, 19.51, 38.7));
  assert(!bridgeAbutmentAt(40, 20, 20.5, 41.3));
  assert(!bridgeAbutmentAt(40, 20, 20, 41));
  assert(!bridgeAbutmentAt(40, 20, 20, 42.5));
});

test('snow borders cross both sides of the old rectangle without changing interior patches', () => {
  let snowInside = 0, bareOutside = 0;
  for (let u = -8; u < 8; u += .125) for (let v = -8; v < 8; v += .125) {
    const inside = winterBoundaryCover(42, u, v, -.1), outside = winterBoundaryCover(42, u, v, .1);
    if (inside > .5) snowInside++;
    if (outside < .5) bareOutside++;
    assert(inside <= outside);
    assert.equal(winterBoundaryCover(42, u, v, -.45), 0);
    assert.equal(winterBoundaryCover(42, u, v, .45), 1);
    const middle = winterPatchCover(42, u, v, Infinity, Infinity);
    assert.equal(Math.max(middle, winterBoundaryCover(42, u, v, -Infinity)), middle);
    assert(Math.abs(winterBoundaryCover(42, u, v, -.00001) - winterBoundaryCover(42, u, v, .00001)) < .002);
  }
  assert(snowInside > 100 && bareOutside > 100, 'Not just erosion on one side of a straight boundary');
});

test('door paths reach the building boundary without detached circular or square landings', () => {
  assert.equal(doorLinkMask(10, 10, 2, 3, 12, 11), 1);
  assert.equal(doorLinkMask(10, 10, 2, 3, 10, 13), 8);
  assert.equal(doorLinkMask(10, 10, 2, 3, 9, 11), 4);
  assert.equal(doorLinkMask(10, 10, 2, 3, 11, 9), 2);
  assert.equal(doorLinkMask(10, 10, 2, 3, 20, 20), 0);
});

test('settled snow forms coherent world-space patches, joins snow edges and leaves traffic clear', () => {
  for (const seed of [1, 42, 0xffffffff]) {
    let snowy = 0, bare = 0, neighbors = 0, rim = 0;
    for (let x = -64; x < 64; x++) for (let y = -64; y < 64; y++) {
      const u = x / 8, v = y / 8;
      assert.equal(winterPatchCover(seed, u, v, .62, 0), 0, 'Road clearance wins even at a snowbank');
      const here = winterPatchCover(seed, u, v, Infinity, Infinity);
      assert(here >= 0 && here <= 1);
      assert.equal(here, winterPatchCover(seed, u, v, Infinity, Infinity));
      assert.equal(winterPatchCover(seed, u, v, Infinity, 0), 1, 'Join the native snow at unpaved edges');
      assert(winterPatchCover(seed, u, v, Infinity, .2) >= here);
      if (here > .5) {
        snowy++;
        if (winterPatchCover(seed, u + 1 / 64, v, Infinity, Infinity) > .5) neighbors++;
      } else bare++;
      if (here > 0 && here < 1) rim++;
      assert(Math.abs(winterPatchCover(seed, u - .00001, v, Infinity, Infinity) -
        winterPatchCover(seed, u + .00001, v, Infinity, Infinity)) < .01, 'No integer-cell/chunk mask seams');
    }
    assert(snowy > 500 && bare > snowy, 'Some settled snow and substantial bare hardscape');
    assert(neighbors > snowy * .95, 'Patches, not isolated white pixel noise');
    assert(rim > 0 && rim < snowy * .25, 'A narrow thaw rim, not a translucent fog layer');
  }
});
