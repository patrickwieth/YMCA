import sharp from 'sharp';
import { cells, key, roadAt, waterAt, cityPoint, urbanAt, type CityPlan } from './CityGenerator.js';

/** Layout minimap, not theme artwork. Match OpenRA's staggered isometric pixels
 * and crop to playable Bounds so the engine's spawn overlays stay aligned. */
export async function cityMapPreview(plan: CityPlan): Promise<Buffer> {
  const mapWidth = plan.size + 8, mapHeight = plan.size * 2 + 16;
  const width = 2 * (mapWidth - 4) - 1, height = mapHeight - 4;
  const data = Buffer.alloc(width * height * 4);
  const buildings = new Set(plan.objects.filter(o => o.entrance).flatMap(o => cells(o).map(p => key(...p))));
  const courts = new Set(plan.objects.filter(o => o.asset.startsWith('urban-court-')).flatMap(o => cells(o).map(p => key(...p))));
  const resources = new Set(plan.resources.map(p => key(...p)));
  const trees = new Set(plan.trees.map(t => key(t.u, t.v)));
  for (let y = 0; y < height; y++) for (let x = 0; x < mapWidth - 4; x++) {
    const mu = x + 2, mv = y + 2;
    const [u, v] = cityPoint(plan, Math.ceil(mv / 2) + mu - (plan.size / 2 + 8), Math.floor(mv / 2) - mu + plan.size / 2);
    const color = resources.has(key(u, v)) ? [94, 153, 64] : buildings.has(key(u, v)) ? [122, 103, 92] :
      courts.has(key(u, v)) ? [139, 147, 126] : trees.has(key(u, v)) ? [91, 109, 99] : roadAt(plan, u, v) ? [89, 89, 91] : waterAt(plan, u, v) ? [52, 83, 108] : urbanAt(plan, u, v) ? [164, 160, 151] : [218, 224, 226];
    for (const px of [2 * x + (mv & 1) - 1, 2 * x + (mv & 1)]) if (px >= 0 && px < width)
      data.set([...color, 255], (y * width + px) * 4);
  }
  // Spawn numbers/ownership are intentionally drawn by the lobby, not baked in.
  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
}
