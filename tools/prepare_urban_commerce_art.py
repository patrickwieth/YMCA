"""Prepare four commerce assets and the previously archived refinery at native density.
Only boundary-connected exact matte colours and reviewed market openings are removed.
--register updates the runtime art catalog; neither mode scales or replaces originals.
"""
from collections import deque
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SUPPLIED = Path('E:/SharedShitzens/src/openRA/retrodiffusion/city und village')
SOURCE = ROOT / 'mods/ca/bits/misc/buildings'
OUTPUT = ROOT / 'art-source/urban-warfare/commerce-art'
SPECS = [
    ('urban-konsum', '1559647658', 'b1b6f01a43b4732707612a0a659e86f31d5ae9f05bdc5cd2dc40378a7050ecd4', (124,124,123), []),
    ('urban-supermarket', '1832009095', 'a373141d12d0337b737e7a8f60bc990b40ae5bca2b720b27c580783495e05458', (125,125,125), []),
    ('urban-weekly-market', '589249354', '8ce697ebe7a9181284d5e2cb35e91e41e320605b1aa9bf78188ad8571c5398c8', (124,124,124),
        [(223,144),(33,126),(161,177),(110,186),(64,171),(149,195),(82,128),(195,190),(195,174),(108,199),(70,179),(82,132),(197,196),(183,176),(76,177)]),
    ('urban-market-hall', '1270030453', 'eaf0b6d336df882e3c88e64e9337aecc922d110a84e09350e266fb31ab853255', (67,67,67), []),
    ('urban-refinery-plant', '590810547', '85eddbc03180f7a5df5586463b7153130a4d4dc1a5d4507a7874b0a284f6454e', (32,32,32), []),
]


# Exact source palette variants observed in otherwise empty border pixels.
MATTE_COLORS = {
    (124,124,123): {(124,124,123),(124,125,123),(124,124,122),(125,124,123)},
    (125,125,125): {(125,125,125),(125,125,124),(124,125,125),(125,124,125)},
    (124,124,124): {(124,124,124),(124,124,125),(125,124,124),(124,125,124)},
    (67,67,67): {(67,67,67),(66,67,67),(67,66,67),(67,67,66)},
    (32,32,32): {(32,32,32),(33,32,32),(32,33,32),(32,32,33)},
}


def source_name(suffix):
    return f'__Isometric_pixel_ar...-{suffix}-0.png' if suffix == '590810547' else f'One_isolated_game_re...-{suffix}-0.png'


def clean(image, matte, seeds):
    image = image.convert('RGBA')
    pixels = image.load()
    colors = MATTE_COLORS[matte]
    w, h = image.size
    queue = deque([(x,0) for x in range(w)] + [(x,h-1) for x in range(w)] +
                  [(0,y) for y in range(h)] + [(w-1,y) for y in range(h)] + list(seeds))
    for x,y in seeds:
        if pixels[x,y][:3] not in colors:
            raise ValueError(f'Matte seed no longer matches source: {x},{y}')
    seen = set()
    while queue:
        x,y = queue.popleft()
        if not (0 <= x < w and 0 <= y < h) or (x,y) in seen:
            continue
        seen.add((x,y))
        if pixels[x,y][:3] not in colors:
            continue
        pixels[x,y] = (*pixels[x,y][:3],0)
        queue.extend(((x-1,y),(x+1,y),(x,y-1),(x,y+1)))
    return image


def prepare():
    staged = []
    # Verify all sources before writing anything. Local originals reproduce the
    # outputs even when the external supplied-art directory is unavailable.
    for asset, suffix, digest, matte, seeds in SPECS:
        name = source_name(suffix)
        destination = SOURCE / name
        origin = SUPPLIED / name
        data = (origin if origin.exists() else destination).read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'Source changed: {name}')
        if destination.exists() and destination.read_bytes() != data:
            raise ValueError(f'Refusing to overwrite original: {name}')
        staged.append((asset, name, digest, matte, seeds, data))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    records = []
    for asset, name, digest, matte, seeds, data in staged:
        destination = SOURCE / name
        if not destination.exists():
            destination.write_bytes(data)
        original = Image.open(destination).convert('RGBA')
        image = clean(original, matte, seeds)
        output = OUTPUT / f'{asset}.png'
        if output.exists():
            previous = output.read_bytes()
            archive = OUTPUT / 'previous' / f'{asset}-{hashlib.sha256(previous).hexdigest()[:16]}.png'
            archive.parent.mkdir(exist_ok=True)
            if not archive.exists():
                archive.write_bytes(previous)
        image.save(output)
        records.append(dict(id=asset, source=name, source_sha256=digest, size=list(image.size),
            alpha_bounds=list(image.getbbox()), exterior_background=sorted(MATTE_COLORS[matte]),
            background_seeds=seeds, pixel_scale=1,
            output=output.relative_to(ROOT).as_posix(),
            status='native-density alpha-reviewed; binding and observed use recorded by runtime catalog / supplied-audit.json'))
    (OUTPUT / 'manifest.json').write_text(json.dumps(records,indent=2)+'\n', encoding='utf-8', newline='\n')
    for name,color in [('light','#d6dfe3'),('dark','#303b43')]:
        review = Image.new('RGBA',(256*len(records),292),color)
        draw = ImageDraw.Draw(review)
        for i,record in enumerate(records):
            draw.text((i*256+8,8),record['id'],fill='black' if name=='light' else 'white')
            review.alpha_composite(Image.open(ROOT/record['output']).convert('RGBA'),(i*256,30))
        review.save(OUTPUT/f'{name}-review.png')
    return records


def register(records):
    """Register native art as controlled income-only buildings, never random filler."""
    art = ROOT / 'art-source/urban-warfare'
    catalog_path = art / 'cutout-catalog.json'
    catalog = json.loads(catalog_path.read_text())
    hashes_path = art / 'source-hashes.json'
    hashes = json.loads(hashes_path.read_text())
    settings = {'urban-konsum': ('u',208), 'urban-supermarket': ('v',216),
                'urban-weekly-market': ('u',208), 'urban-market-hall': ('u',208), 'urban-refinery-plant': ('u',232)}
    ids = {r['id'] for r in records}
    catalog = [r for r in catalog if r['id'] not in ids]
    for r in records:
        frontage, ground_y = settings[r['id']]
        catalog.append(dict(r, category='building', districts=['industrial' if r['id']=='urban-refinery-plant' else 'residential'],
            footprint_size=[2,2], frontage=frontage, ground_in_cutout=[128,ground_y],
            ground=[128,ground_y], crop=[0,0,256,256], sources={r['source']:r['source_sha256']},
            status='native-density commerce source; controlled income objective placement'))
        hashes[r['source']] = r['source_sha256']
    catalog_path.write_text(json.dumps(catalog,indent=2)+'\n', encoding='utf-8', newline='\n')
    hashes_path.write_text(json.dumps(hashes,indent=2)+'\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    records = prepare()
    import sys
    if '--register' in sys.argv:
        register(records)
    for record in records:
        print(record['id'], record['alpha_bounds'], record['status'])
