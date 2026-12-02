"""Reproducible native-density cut-and-paste, never replacement artwork.

Only source pixels and binary masks are allowed. Optional repairs copy bounded
source patches at 1:1 density without blending, recoloring, rotation or mirroring.
Explicitly user-approved pixel_scale derivatives use nearest-neighbour only;
all existing cuts remain native-density by default.
Outputs are development assets, not registered actors or a finished urban kit.
"""
from collections import deque
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'mods/ca/bits/misc/buildings'
ART = ROOT / 'art-source/urban-warfare'
OUTPUT = ART / 'cutouts'
SOURCE_HASHES = json.loads((ART / 'source-hashes.json').read_text(encoding='utf-8'))
CUTS = [spec for path in sorted(ART.glob('source-cuts*.json'))
        for spec in json.loads(path.read_text(encoding='utf-8'))]
# Reviewed masks are expressed against a pinned, archived cutout rectangle, then
# converted to original source coordinates. Every preparer uses this same mask;
# no runtime filename override or destructive modification of supplied art.
ALPHA_MASKS_PATH = ART / 'source-alpha-masks.json'
if ALPHA_MASKS_PATH.exists():
    alpha_masks = json.loads(ALPHA_MASKS_PATH.read_text(encoding='utf-8'))
    for spec in CUTS:
        if spec['id'] not in alpha_masks:
            continue
        correction = alpha_masks[spec['id']]
        x, y = correction['reference_crop'][:2]
        if 'polygon' in correction:
            spec['alpha_keep_polygon'] = [[u+x,v+y] for u,v in correction['polygon']]
        spec['exclude'] = spec.get('exclude', []) + [
            [[u+x,v+y] for u,v in hole] for hole in correction.get('exclude', [])]
        if 'transparent_rgb' in correction:
            spec['transparent_rgb'] = spec.get('transparent_rgb', []) + correction['transparent_rgb']
        for field in ('ground', 'site_size', 'exterior_background'):
            if field in correction:
                spec[field] = correction[field]
        if correction.get('keep_largest_component'):
            spec['keep_largest_component'] = True
        if spec['category'] in ('building', 'building-group'):
            original_width = correction['reference_crop'][2] - correction['reference_crop'][0]
            spec['footprint_size'] = [2, 2] if original_width >= 150 else [1, 1]
        spec['alpha_review'] = correction['notes']


def source_image(name):
    path = SOURCE / name
    if path.resolve().parent != SOURCE.resolve():
        raise ValueError('Source must be a supplied building-directory file')
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if SOURCE_HASHES.get(name) != digest:
        raise ValueError(f'Source is new or replaced: inventory/review it before recutting {name}')
    return Image.open(path).convert('RGBA'), digest


def source_reference(spec):
    source, digest = source_image(spec['source'])
    if 'source_sha256' in spec and digest != spec['source_sha256']:
        raise ValueError(f"Source replaced: re-review cut {spec['id']}")
    sources = {spec['source']: digest}
    if 'base_polygon' in spec:
        base_mask = Image.new('L', source.size)
        ImageDraw.Draw(base_mask).polygon([tuple(p) for p in spec['base_polygon']], fill=255)
        source.putalpha(ImageChops.multiply(source.getchannel('A'), base_mask))
    for repair in spec.get('repairs', []):
        if not repair.get('reason'):
            raise ValueError('Every cut-and-paste repair needs an explanation')
        donor, donor_hash = source_image(repair['source'])
        sources[repair['source']] = donor_hash
        box = repair['crop']
        assert 0 <= box[0] < box[2] <= donor.width
        assert 0 <= box[1] < box[3] <= donor.height
        patch = donor.crop(box)
        x, y = repair['at']
        assert 0 <= x <= source.width-patch.width and 0 <= y <= source.height-patch.height
        # Binary coverage copies exact RGBA, including any source alpha, without blending.
        coverage = patch.getchannel('A').point(lambda a: 255 if a else 0)
        if 'exterior_background' in repair:
            # Remove only boundary-connected donor background BEFORE copying.
            # Masking it after paste would punch transparent holes in the base.
            colors = {tuple(c) for c in repair['exterior_background']}
            candidates = {(px, py) for py in range(patch.height) for px in range(patch.width)
                          if patch.getpixel((px, py))[:3] in colors}
            queue = deque((px, py) for px, py in candidates
                          if px in (0, patch.width - 1) or py in (0, patch.height - 1))
            while queue:
                point = queue.popleft()
                if point not in candidates:
                    continue
                candidates.remove(point)
                coverage.putpixel(point, 0)
                px, py = point
                queue.extend([(px-1, py), (px+1, py), (px, py-1), (px, py+1)])
        if 'retain_rgb' in repair:
            # Exact donor-palette selection can retain thin branches without
            # also copying the road/sky between them. No colors are synthesized.
            allowed = {tuple(rgb) for rgb in repair['retain_rgb']}
            palette_mask = Image.new('L', patch.size)
            palette_mask.putdata([255 if p[:3] in allowed else 0 for p in patch.getdata()])
            coverage = ImageChops.multiply(coverage, palette_mask)
        if 'polygon' in repair:
            shape = Image.new('L', patch.size)
            ImageDraw.Draw(shape).polygon([tuple(p) for p in repair['polygon']], fill=255)
            coverage = ImageChops.multiply(coverage, shape)
        if repair.get('preserve_alpha', False):
            coverage = ImageChops.multiply(coverage, source.getchannel('A').crop((x, y, x + patch.width, y + patch.height)))
        source.paste(patch, (x, y), coverage)
    return source, sources


def extract(spec):
    reference, sources = source_reference(spec)
    mask = Image.new('L', reference.size)
    ImageDraw.Draw(mask).polygon([tuple(p) for p in spec['polygon']], fill=255)
    for hole in spec.get('exclude', []):
        ImageDraw.Draw(mask).polygon([tuple(p) for p in hole], fill=0)
    if 'alpha_keep_polygon' in spec:
        keep = Image.new('L', reference.size)
        ImageDraw.Draw(keep).polygon([tuple(p) for p in spec['alpha_keep_polygon']], fill=255)
        mask = ImageChops.multiply(mask, keep)
    masked = reference.copy()
    masked.putalpha(ImageChops.multiply(reference.getchannel('A'), mask))
    if 'exterior_background' in spec:
        background = spec['exterior_background']
        colors = {tuple(background)} if isinstance(background[0], int) else {tuple(c) for c in background}
        pixels = masked.load()
        candidates = {(x, y) for y in range(masked.height) for x in range(masked.width)
                      if pixels[x, y][3] and pixels[x, y][:3] in colors}
        queue = deque((x, y) for x, y in candidates if any(
            not (0 <= nx < masked.width and 0 <= ny < masked.height)
            or not pixels[nx, ny][3]
            for nx, ny in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]))
        # Explicit reviewed seeds handle matte visible through enclosed frame gaps.
        for point in spec.get('background_seeds', []):
            point = tuple(point)
            if point not in candidates:
                raise ValueError(f'Background seed is not a declared matte color: {point}')
            queue.append(point)
        while queue:
            point = queue.popleft()
            if point not in candidates:
                continue
            candidates.remove(point)
            x, y = point
            pixels[x, y] = (*pixels[x, y][:3], 0)
            queue.extend([(x-1,y),(x+1,y),(x,y-1),(x,y+1)])
    if 'transparent_rgb' in spec:
        # Explicit exact backdrop colors, including enclosed machinery/fence gaps.
        removed = {tuple(rgb) for rgb in spec['transparent_rgb']}
        masked.putdata([(*p[:3], 0) if p[:3] in removed else p for p in masked.getdata()])
    if 'retain_rgb' in spec:
        # Optional exact source-palette selection within the hand-bounded mask,
        # e.g. paint without its surrounding asphalt. This only removes alpha.
        allowed = {tuple(rgb) for rgb in spec['retain_rgb']}
        masked.putdata([p if p[:3] in allowed else (*p[:3],0) for p in masked.getdata()])
    if spec.get('keep_largest_component'):
        # Only explicitly reviewed, single continuous objects (e.g. a vehicle).
        # Remove disconnected backdrop speckles, never repaint edge pixels.
        alpha = masked.getchannel('A')
        remaining = {(x,y) for y in range(masked.height) for x in range(masked.width) if alpha.getpixel((x,y))}
        largest = set()
        while remaining:
            component = {remaining.pop()}
            queue = deque(component)
            while queue:
                x,y = queue.popleft()
                for dx in (-1,0,1):
                    for dy in (-1,0,1):
                        point = (x+dx,y+dy)
                        if point in remaining:
                            remaining.remove(point); component.add(point); queue.append(point)
            if len(component) > len(largest): largest = component
        alpha.putdata([255 if (x,y) in largest else 0 for y in range(masked.height) for x in range(masked.width)])
        masked.putalpha(alpha)
    bounds = masked.getbbox()
    assert bounds is not None
    scale = spec.get('pixel_scale', 1)
    if scale != 1:
        if scale not in (.25, .5) or not spec.get('scale_approval'):
            raise ValueError('Downsampling requires an explicitly approved nearest-neighbour scale')
        # Align the source crop to eighths so the approved ratios produce exact
        # integer dimensions and anchors, without an implicit second resampling.
        bounds = (bounds[0]//8*8, bounds[1]//8*8,
                  (bounds[2]+7)//8*8, (bounds[3]+7)//8*8)
    cut = masked.crop(bounds)
    for got, expected in zip(cut.getdata(), reference.crop(bounds).getdata()):
        assert got[3] == 0 or got == expected
    if scale != 1:
        cut = cut.resize((int(cut.width*scale), int(cut.height*scale)), Image.Resampling.NEAREST)
    return cut, bounds, sources


def prepare():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    records = []
    ids = set()
    for spec in CUTS:
        assert spec['id'] not in ids, 'Duplicate cutout ID'
        ids.add(spec['id'])
        cut, bounds, sources = extract(spec)
        output = OUTPUT / (spec['id'] + '.png')
        cut.save(output)
        for name, digest in sources.items():
            assert hashlib.sha256((SOURCE / name).read_bytes()).hexdigest() == digest
        metadata = dict(spec)
        if 'source_corners' in spec.get('foundation', {}):
            metadata['foundation'] = dict(spec['foundation'], coordinates='cutout-pixels',
                review=spec['foundation'].get('notes', 'Source-space base review; hidden rear closure inferred.'),
                corners=[[(x-bounds[0])*spec.get('pixel_scale',1), (y-bounds[1])*spec.get('pixel_scale',1)] for x, y in spec['foundation']['source_corners']])
        records.append(dict(metadata, source_sha256=sources[spec['source']], sources=sources,
                            crop=list(bounds), ground_in_cutout=[(spec['ground'][0]-bounds[0])*spec.get('pixel_scale',1),
                                                               (spec['ground'][1]-bounds[1])*spec.get('pixel_scale',1)],
                            size=list(cut.size), output=output.relative_to(ROOT).as_posix(),
                            status='source-cut-only; runtime placement and footprint pending'))
    (ART / 'cutout-catalog.json').write_text(json.dumps(records, indent=2) + '\n', encoding='utf-8', newline='\n')
    # Review native pixels at integer enlargement on light AND dark backgrounds.
    review = ART / 'reviews/current'
    review.mkdir(parents=True, exist_ok=True)
    for page in range((len(CUTS)+3)//4):
        for name, color, text in [('dark', (45,55,60), 'white'), ('light', (210,220,230), 'black')]:
            sheet = Image.new('RGB', (1000,640), color)
            draw = ImageDraw.Draw(sheet)
            for i, spec in enumerate(CUTS[page*4:page*4+4]):
                cut = Image.open(OUTPUT / (spec['id']+'.png'))
                factor = min(2, 460//cut.width, 275//cut.height)
                cut = cut.resize((cut.width*factor, cut.height*factor), Image.Resampling.NEAREST)
                x, y = i%2*500+20, i//2*320+10
                sheet.paste(cut, (x,y), cut)
                draw.text((x,y+285), spec['id'], fill=text)
            sheet.save(review / f'{name}-{page}.png')
    print(f'Extracted {len(records)} source-only cutouts; originals preserved. No runtime integration.')


if __name__ == '__main__':
    prepare()
