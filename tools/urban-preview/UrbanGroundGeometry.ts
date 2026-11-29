// Native ground masks and integer source-coordinate mapping; never tint or rescale art.
// Keep the matching native rasterizer in UrbanCityExporter.cs pixel-identical.
function snowHash(seed: number, x: number, y: number): number {
  return ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ seed) >>> 0) % 1024 / 1023;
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
export function winterSnowAt(seed: number, u: number, v: number, threshold: number): boolean {
  return threshold < 1 && snowNoise(seed, u * 1.3, v * 1.3) * .8 +
    snowNoise(seed ^ 0x51a7, u * 7, v * 7) * .2 > threshold;
}
// Tile a reviewed source rhombus by integer translations, not by repeating a
// tiny rectangular crack/rut fragment (which made artificial chevron patterns).
export function diamondSample(gx: number, gy: number, width: number, height: number): [number, number] {
  const u = Math.floor((gx * height + gy * width) / (width * height));
  const v = Math.floor((-gx * height + gy * width) / (width * height));
  return [gx - (u - v) * width / 2 + width / 2, gy - (u + v) * height / 2];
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
