"""Cut-and-paste pedestrian/alley connection kit. No painting/resampling/blending.

Every opaque output pixel is an exact pixel from one of two bounded donor cuts,
optionally reflected horizontally. The center splice covers the ends of branch
cuts with source paving, not fabricated corner masonry or copied snowy margins.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'art-source/urban-warfare'
SOURCES = ART / 'sources/streets-20261130'
OUTPUT = ART / 'path-kit'
DIRECTIONS = ((-1, 0), (0, 1), (1, 0), (0, -1))
STYLES = {
    'footpath': dict(source='__Isometric_pixel_ar...-1634014485-0.png', offset_y=33, width=0.3125),
    'alley': dict(source='__Isometric_pixel_ar...-1042883937-0.png', offset_y=29, width=0.4375),
}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def import_sources(folder):
    # Explicit whitelist: do not scoop unrelated art into the runtime catalog.
    names = [
        '__A_narrow_pedestria...-155023999-0.png',
        '__Isometric_pixel_ar...-1042883937-0.png',
        '__A_narrow_service_a...-913348670-0.png',
        '__Isometric_pixel_ar...-855894646-0.png',
        '__Isometric_pixel_ar...-1634014485-0.png',
        '__A_compact_late_Sov...-882720105-0.png',
        '__Isometric_pixel_ar...-590810547-0.png',
        '__A_late_Soviet_boxy...-28458656-0.png',
        '__A_compact_late_Sov...-1456745123-0.png',
    ]
    SOURCES.mkdir(parents=True, exist_ok=True)
    records = []
    for name in names:
        original, target = folder / name, SOURCES / name
        data = original.read_bytes()
        if target.exists() and target.read_bytes() != data:
            raise ValueError(f'Refusing to replace archived original: {name}')
        if not target.exists():
            target.write_bytes(data)
        with Image.open(target) as image:
            records.append(dict(filename=name, sha256=sha(target), size=list(image.size)))
    (SOURCES / 'inventory.json').write_text(json.dumps(dict(
        source_directory=str(folder), files=records,
        note='Byte-identical supplied originals; vehicle cuts/bindings are separate from this path kit.'
    ), indent=2) + '\n', encoding='utf-8')


def membership(x, y, mask, width):
    """Pixel-center 2:1 ground coordinates; bits match existing urban road masks."""
    u = (x + .5 - 64) / 128 + (y + .5 - 32) / 64
    v = -(x + .5 - 64) / 128 + (y + .5 - 32) / 64
    if abs(u) >= .5 or abs(v) >= .5:
        return None
    half = width / 2
    core = abs(u) <= half and abs(v) <= half
    along_u = abs(v) <= half and ((u < 0 and mask & 1) or (u >= 0 and mask & 4))
    along_v = abs(u) <= half and ((v >= 0 and mask & 2) or (v < 0 and mask & 8))
    if not (core or along_u or along_v):
        return None
    # Straight v tiles are EXACT horizontal reflections, including their center.
    # At real junctions use a symmetric center splice of the two source cuts.
    # No original kerb/snow strip is ever copied across a connection.
    if core:
        if not mask & 5 and mask & 10:
            return 'v'
        if mask & 5 and mask & 10:
            return 'u' if x >= 64 else 'v'
        return 'u'
    return 'u' if along_u else 'v'


def donor(x, y, axis, style):
    return (x if axis == 'u' else 127 - x), y + style['offset_y']


def assemble(source, style, mask):
    image = Image.new('RGBA', (128, 64))
    origins = []
    for y in range(64):
        for x in range(128):
            axis = membership(x, y, mask, style['width'])
            if axis is None:
                continue
            sx, sy = donor(x, y, axis, style)
            image.putpixel((x, y), source.getpixel((sx, sy)))
            origins.append((x, y, sx, sy))
    return image, origins


def preview(tiles, style_name):
    sheet = Image.new('RGBA', (4 * 280, 4 * 170), (111, 133, 148, 255))
    draw = ImageDraw.Draw(sheet)
    for mask, tile in enumerate(tiles):
        x, y = mask % 4 * 280 + 12, mask // 4 * 170 + 22
        draw.text((x, y - 18), f'{style_name} {mask:02x}', fill='white')
        sheet.alpha_composite(tile.resize((256, 128), Image.Resampling.NEAREST), (x, y))
    sheet.convert('RGB').save(OUTPUT / f'{style_name}-contact.png')
    # Actual adjacent cell placement, not disconnected thumbnail assertions.
    routes = set()
    for u in range(1, 10):
        routes.add((u, 3)); routes.add((u, 7))
    for v in range(1, 10):
        routes.add((3, v)); routes.add((7, v))
    for p in ((4, 4), (4, 5), (5, 5), (6, 5), (7, 5)):
        routes.add(p)
    canvas = Image.new('RGBA', (1408, 736), (199, 212, 220, 255))
    for u, v in sorted(routes):
        mask = sum(1 << i for i, (du, dv) in enumerate(DIRECTIONS) if (u + du, v + dv) in routes)
        canvas.alpha_composite(tiles[mask], (640 + (u - v) * 64, (u + v) * 32))
    canvas.convert('RGB').save(OUTPUT / f'{style_name}-network.png')


def prepare():
    inventory = json.loads((SOURCES / 'inventory.json').read_text(encoding='utf-8'))
    for record in inventory['files']:
        if sha(SOURCES / record['filename']) != record['sha256']:
            raise ValueError(f'Supplied source changed: {record["filename"]}')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    provenance = dict(version=1, tile_size=[128, 64], anchor=[64, 32],
        directions=DIRECTIONS, operations=['bounded source cuts', 'horizontal reflection', 'binary alpha masks', 'integer translation'],
        status='Source-derived connection artwork; runtime use must be verified separately.', styles={})
    for name, style in STYLES.items():
        source = Image.open(SOURCES / style['source']).convert('RGBA')
        tiles = []
        records = []
        for mask in range(16):
            image, origins = assemble(source, style, mask)
            path = OUTPUT / f'{name}-{mask:02x}.png'
            image.save(path)
            tiles.append(image)
            records.append(dict(mask=mask, filename=path.name, sha256=sha(path), opaque_pixels=len(origins),
                donor_bounds=[min(p[2] for p in origins), min(p[3] for p in origins), max(p[2] for p in origins) + 1, max(p[3] for p in origins) + 1]))
        preview(tiles, name)
        provenance['styles'][name] = dict(**style, source_sha256=sha(SOURCES / style['source']), tiles=records,
            provenance_rule='For each covered pixel: source_x=x for u/core or 127-x for v; source_y=y+offset_y. RGBA copied exactly.')
    (OUTPUT / 'provenance.json').write_text(json.dumps(provenance, indent=2) + '\n', encoding='utf-8', newline='\n')
    print('Prepared footpath/alley cuts and all connection masks, with native-density network reviews.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--import-from', type=Path)
    args = parser.parse_args()
    if args.import_from:
        import_sources(args.import_from)
    prepare()
