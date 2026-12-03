// Native ground masks and integer source-coordinate mapping; never tint or rescale art.
// Keep the matching native rasterizer in UrbanCityExporter.cs pixel-identical.
// Exterior loading-door circulation stays traversable snow, not a decorative
// paved frame around the entire compound. Never suppress ground inside a parcel.
export function industrialSnowEdge(blocks: readonly { left: number; right: number; top: number; bottom: number; district: string }[], u: number, v: number): boolean {
  return !blocks.some(b => u >= b.left && u < b.right && v >= b.top && v < b.bottom) &&
    blocks.some(b => b.district === 'industrial' && u >= b.left-1 && u <= b.right && v >= b.top-1 && v <= b.bottom);
}
// Continuous city extents along a street, including the half-cell ground rim.
export function urbanStreetRuns(plan:{blocks:readonly {left:number;right:number;top:number;bottom:number;district:string}[];river:number;riverReach:readonly number[]},street:{axis:string;fixed:number}):[number,number][] {
  const runs:[number,number][]=[];
  for(const b of plan.blocks) if(b.district!=='village') {
    const crossMin=street.axis==='u'?b.top-1:b.left-1, crossMax=street.axis==='u'?b.bottom:b.right;
    if(street.fixed>=crossMin && street.fixed<=crossMax)
      runs.push(street.axis==='u'?[b.left-1.5,b.right+.5]:[b.top-1.5,b.bottom+.5]);
  }
  if(street.axis==='u' && Math.abs(street.fixed-plan.river)<=3) runs.push([plan.riverReach[0]-.5,plan.riverReach[1]+.5]);
  if(street.axis==='v' && street.fixed>=plan.riverReach[0] && street.fixed<=plan.riverReach[1]) runs.push([plan.river-3.5,plan.river+3.5]);
  return runs;
}
// Asphalt ends as a rounded tongue into the existing dirt road. Sidewalks end
// sooner, so no curb/barrier crosses the driving lane. No change to logical roads.
export function roadEndProfile(runs:readonly (readonly number[])[],along:number,half:number):[number,number] {
  let outside=Infinity;
  for(const [left,right] of runs) outside=Math.min(outside,Math.max(left-along,0,along-right));
  if(outside>=1) return [0,0];
  const core=half*Math.sqrt(Math.max(0,1-outside*outside));
  return [core,core+(.62-half)*Math.max(0,1-outside/.5)];
}
function snowHash(seed: number, x: number, y: number): number {
  let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function snowNoise(seed: number, u: number, v: number): number {
  const x = Math.floor(u), y = Math.floor(v);
  const fx = u - x, fy = v - y;
  const tx = fx * fx * (3 - 2 * fx), ty = fy * fy * (3 - 2 * fy);
  const a = snowHash(seed, x, y), b = snowHash(seed, x + 1, y);
  const c = snowHash(seed, x, y + 1), d = snowHash(seed, x + 1, y + 1);
  const top = a + (b - a) * tx, bottom = c + (d - c) * tx;
  return top + (bottom - top) * ty;
}
// Rural road shoulders vary continuously in world space, never per tile.
// Urban streets and the approved narrow path kit are deliberately unaffected.
export function ruralRoadHalfWidth(seed: number, u: number, v: number): number {
  return .29 + (snowNoise(seed ^ 0x36a9, u * 1.1, v * 1.1) - .5) * .12;
}
// Change long-road donor orientation in coarse stretches (180 degrees preserves
// rut direction and native pixel density), not a different stamp in every cell.
export function ruralRoadFlip(seed:number, along:number, fixed:number):boolean {
  return snowHash(seed ^ 0x1597,Math.floor(along/3),fixed)>.5;
}
export function ruralRoadSnowCover(seed:number,along:number,cross:number):number {
  const field=snowNoise(seed ^ 0x61b9,along*.32,cross*2);
  const drift=snowNoise(seed ^ 0x321d,along*1.1,cross*5);
  const rutOffset=.13+(snowNoise(seed ^ 0x5721,along*.6,0)-.5)*.045;
  const rut=Math.max(0,1-Math.abs(Math.abs(cross)-rutOffset)/.055);
  const center=Math.max(0,1-Math.abs(cross)/.085);
  const shoulder=Math.max(0,Math.min(1,(Math.abs(cross)-.19)/.12));
  return Math.min(.72,(center*(.08+field*.48)+shoulder*(.12+drift*.55)+Math.max(0,field-.57)*.7)*(1-rut*.9));
}
// Coverage chooses opaque source pixels or the REAL terrain underneath. Never
// paint a tinted snow swatch over native snow: that produced a translucent veil
// and differently lit cyan triangles at ground-chunk boundaries.
export function snowPixelVisible(seed:number,u:number,v:number,cover:number):boolean {
  const threshold=.08+.84*(snowNoise(seed^0x2a71,u*3.1,v*3.1)*.65+
    snowNoise(seed^0x19b3,u*13,v*13)*.35);
  return cover>=threshold;
}
export function cityShoulderSnow(seed:number,u:number,v:number,edge:number):number {
  // Continuous world-space drift, confined to the actual hardscape rim.
  // Never repeat a contour per cell or grow paving out into the snow.
  const width=.045+snowNoise(seed^0x6a21,u*.65,v*.65)*.035+
    snowNoise(seed^0x3971,u*2.7,v*2.7)*.12+snowNoise(seed^0x5319,u*7.1,v*7.1)*.02;
  return Math.max(0,Math.min(1,(width-edge)/.035));
}
export function riverBankWidth(seed:number,u:number,v:number):number {
  return .75+snowNoise(seed^0x1873,u*.65,v*.65)*.3;
}
export function riverBankSnow(seed:number,u:number,v:number,distance:number,width:number):number {
  return Math.max(0,Math.min(1,((distance-1.5)/width-.08+snowNoise(seed^0x3581,u*.9,v*.9)*.35)/.48));
}
export function quayEndEarth(seed:number,u:number,v:number,endDistance:number):boolean {
  return endDistance<2 && endDistance<.35+snowNoise(seed^0x2781,u*2,v*2)*1.25;
}
export function farmPathDistance(x:number,y:number,w:boolean,e:boolean,n:boolean,s:boolean):number {
  // Quarter-circle fillet for two perpendicular branches; geometry is purely
  // visual and stays within the existing walkable cell/corridor.
  if(Number(w)+Number(e)+Number(n)+Number(s)===2 && w!==e && n!==s) {
    const a=x*(e?1:-1), b=y*(s?1:-1), r=.24;
    if(a<r && b<r) return Math.abs(Math.sqrt((a-r)**2+(b-r)**2)-r);
    return Math.min(a>=r?Math.abs(b):Infinity,b>=r?Math.abs(a):Infinity);
  }
  return Math.min((x<0?w:e)?Math.abs(y):Infinity,(y<0?n:s)?Math.abs(x):Infinity);
}
export function farmPathWidth(seed:number,u:number,v:number):number {
  return .12+snowNoise(seed^0x179b,u*1.6,v*1.6)*.035;
}
export function asphaltRepairAt(seed:number,u:number,v:number):boolean {
  return snowNoise(seed^0x7253,u*.75,v*.75)*.8+snowNoise(seed^0x3a15,u*3,v*3)*.2>.61;
}
export function asphaltWear(seed:number,u:number,v:number):boolean {
  return snowHash(seed^0x6197,u,v)<.29;
}
// Worn rural earth uses existing dirt pixels and exposed native snow.
// Shapes are world-space and smoothly feathered, never square terrain plates.
export function ruralDirtCover(seed: number, u: number, v: number, patches: readonly number[][], tracks: readonly number[][]): number {
  const noise = snowNoise(seed ^ 0x7261, u*1.3, v*1.3);
  const warp = (snowNoise(seed ^ 0x51b3,u*.8,v*.8)-.5)*.22 +
    (snowNoise(seed ^ 0x34a7,u*2.1,v*2.1)-.5)*.09 +
    (snowNoise(seed ^ 0x1793,u*6,v*6)-.5)*.025;
  let cover=0;
  for(const p of patches) {
    const dx=(u-p[0])/p[2],dy=(v-p[1])/p[3];
    const edge=1-Math.sqrt(dx*dx+dy*dy)+warp;
    const exposed=Math.max(0,Math.min(1,(noise-.3)/.32));
    const feather=Math.max(0,Math.min(1,edge/.6));
    cover=Math.max(cover,feather*feather*(3-2*feather)*(.64+exposed*.28));
  }
  for(const p of tracks) {
    const dx=p[2]-p[0],dy=p[3]-p[1];
    const t=Math.max(0,Math.min(1,((u-p[0])*dx+(v-p[1])*dy)/(dx*dx+dy*dy)));
    const x=u-p[0]-t*dx,y=v-p[1]-t*dy;
    const width=p[4]*(.8+noise*.4);
    const edge=Math.max(0,Math.min(1,(width-Math.sqrt(x*x+y*y))/.08));
    cover=Math.max(cover,edge*(p[5]+(p[6]-p[5])*t));
  }
  return cover;
}
export function ruralPathSnowCover(seed:number,u:number,v:number):number {
  return .08+snowNoise(seed ^ 0x6851,u*2.2,v*2.2)*.16;
}
// Broad settled snow, not independent white holes in individual paving tiles.
// World-space sampling keeps patches continuous across cell/chunk boundaries.
export function winterPatchCover(seed: number, u: number, v: number, streetDistance: number, edgeDistance: number): number {
  if (streetDistance <= .62) return 0;
  const field = snowNoise(seed ^ 0x7139, u * .55, v * .55) * .8 +
    snowNoise(seed ^ 0x51a7, u * 1.7, v * 1.7) * .17 + snowNoise(seed, u * 5, v * 5) * .03;
  const threshold = .58 + Math.max(0, .95 - streetDistance) * .6 - Math.max(0, 1 - edgeDistance / .65) * .65;
  return Math.max(0, Math.min(1, (field - threshold) / .012));
}
// Signed distance to a constructed/unpaved boundary. The same world-space
// contour is used on BOTH sides, allowing bare tongues as well as snow tongues.
export function winterBoundaryCover(seed: number, u: number, v: number, signedDistance: number): number {
  const drift = (snowNoise(seed ^ 0x4b19, u * .8, v * .8) * .8 +
    snowNoise(seed ^ 0x1283, u * 2.4, v * 2.4) * .2 - .5) * .85;
  return Math.max(0, Math.min(1, (signedDistance + drift) / .025 + .5));
}
// Extend the last walkway half-cell toward the actual occupied building edge,
// rather than leaving an isolated bare landing on the snow in front of it.
export function doorLinkMask(u: number, v: number, width: number, height: number, eu: number, ev: number): number {
  let mask = 0;
  for (const [du, dv, bit] of [[-1, 0, 1], [0, 1, 2], [1, 0, 4], [0, -1, 8]])
    if (eu + du >= u && eu + du < u + width && ev + dv >= v && ev + dv < v + height) mask |= bit;
  return mask;
}
// Tile a reviewed source rhombus by integer translations, not by repeating a
// tiny rectangular crack/rut fragment (which made artificial chevron patterns).
export function diamondSample(gx: number, gy: number, width: number, height: number): [number, number] {
  const u = Math.floor((gx * height + gy * width) / (width * height));
  const v = Math.floor((-gx * height + gy * width) / (width * height));
  return [gx - (u - v) * width / 2 + width / 2, gy - (u + v) * height / 2];
}
// Long sidewalk panels from the TOP walking surface of the supplied wall/road
// donor. Source coordinates u=8..152, v=2..22 exclude its damaged lip/drain band.
// Orient the long axis along the road, not across it. Each 128x16 source-space
// panel is a contiguous native-density cut; only panel boundaries change phase.
// Seeded offsets and 180-degree reversal prevent a cell-period damage stamp.
export function sidewalkSample(seed:number,gx:number,gy:number,alongU:boolean):[number,number] {
  const a=(gx+2*gy)/2, b=(-gx+2*gy)/2;
  const along=alongU?a:b, across=alongU?b:a;
  const panel=Math.floor(along/128), band=Math.floor(across/16);
  const variant=Math.floor(snowHash(seed^0x4ab1,panel,band)*16777216)%10;
  let su=along-panel*128, sv=across-band*16;
  if(snowHash(seed^0x153b,panel,band)>.5) { su=128-su; sv=16-sv; }
  su+=8+4*(variant%5); sv+=2+4*Math.floor(variant/5);
  return [100+su-sv,38+(su+sv)/2];
}
// Ground chunks span several rows beyond their actor center. A fixed -4096
// sorting offset can place their water pixels ABOVE the lower quay wall faces.
// Put every ground actor below the entire supported map's actor depth range.
export function groundLayerDepth(width: number, height: number): number {
  return -(width + height) * 2048;
}
export function bridgeAbutmentAt(river: number, crossing: number, u: number, v: number): boolean {
  const distance = Math.abs(v - river);
  // Stone shoulders beneath the ends of the existing bridge, never a wider crossing.
  // Binary terrain remains water; GroundLevelBridge still supplies traversability.
  return Math.abs(u - crossing) < .5 && distance >= 1.25 && distance < 2.5;
}
