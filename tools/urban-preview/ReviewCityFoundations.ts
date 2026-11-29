import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { buildingFootprint, type CityAsset } from './CityGenerator.js';

// Review overlays only. Never write into source/cutout/game-art directories.
const root = resolve('../..');
const catalog: (CityAsset & { output: string })[] = JSON.parse(await readFile(resolve(root, 'art-source/urban-warfare/cutout-catalog.json'), 'utf8'));
const output = resolve(root, 'art-source/urban-warfare/reviews/foundations');
await mkdir(output, { recursive: true });
const all = process.argv.includes('--all');
const reviewed = catalog.filter(a => a.foundation || (all && ['building', 'building-group'].includes(a.category)));
const overview: { id: string; image: Buffer; calibrated: boolean }[] = [];
for (const asset of reviewed) {
  for (const mirrored of [false, true]) {
    const [width, height] = buildingFootprint(asset, mirrored);
    const [anchorX, anchorY] = asset.ground_in_cutout!;
    const gx = mirrored ? asset.size[0] - anchorX : anchorX;
    const pad = 100, imageWidth = asset.size[0] + pad * 2, imageHeight = asset.size[1] + pad * 2;
    const occupied = [[-width / 2, -height / 2], [width / 2, -height / 2], [width / 2, height / 2], [-width / 2, height / 2]]
      .map(([u, v]) => `${pad + gx + 64 * (u - v)},${pad + anchorY + 32 * (u + v)}`).join(' ');
    const wall = (asset.foundation?.corners ?? []).map(([x, y]) => `${pad + (mirrored ? asset.size[0] - x : x)},${pad + y}`).join(' ');
    const overlay = Buffer.from(`<svg width="${imageWidth}" height="${imageHeight}" xmlns="http://www.w3.org/2000/svg">
      <polygon points="${occupied}" fill="none" stroke="#00ff80" stroke-width="2"/>
      <polygon points="${wall}" fill="none" stroke="#ff4050" stroke-width="2"/>
      <circle cx="${pad + gx}" cy="${pad + anchorY}" r="3" fill="#00bfff"/>
      <text x="12" y="24" fill="white" font-size="14">${asset.id}: ${width} x ${height}${mirrored ? ' reflected' : ''}</text>
      <text x="12" y="44" fill="white" font-size="12">Green: occupied cells. ${asset.foundation ? 'Red: reviewed base.' : 'NO explicit base review yet.'} Blue: ground anchor.</text>
    </svg>`);
    let image = sharp(await readFile(resolve(root, asset.output)));
    if (mirrored) image = image.flop();
    const review = await sharp({ create: { width: imageWidth, height: imageHeight, channels: 4, background: '#30383f' } })
      .composite([{ input: await image.png().toBuffer(), left: pad, top: pad }, { input: overlay }]).png().toBuffer();
    await writeFile(resolve(output, `${asset.id}${mirrored ? '-reflected' : ''}.png`), review);
    if (!mirrored) overview.push({ id: asset.id, image: review, calibrated: !!asset.foundation });
  }
}
for (let page = 0; page * 9 < overview.length; page++) {
  const panels = overview.slice(page * 9, (page + 1) * 9);
  await sharp({ create: { width: 1500, height: 1260, channels: 4, background: '#30383f' } })
    .composite(await Promise.all(panels.map(async (p, i) => ({ input: await sharp(p.image).resize(500, 420, { fit: 'contain', background: '#30383f' }).png().toBuffer(), left: i % 3 * 500, top: Math.floor(i / 3) * 420 }))))
    .png().toFile(resolve(output, `overview-${page}.png`));
}
await writeFile(resolve(output, 'review-index.json'), JSON.stringify(overview.map(({ id, calibrated }) => ({ id, calibrated })), null, 2) + '\n');
console.log(output);
