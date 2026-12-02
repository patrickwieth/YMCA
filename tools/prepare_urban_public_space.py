"""Targeted source-pixel rework: unpack park props and remove the cottage slab.
Original sources and previous generated pixels are retained; no painting/resampling.
"""
import hashlib
import json
from PIL import Image, ImageDraw
import prepare_urban_source_cuts as cuts


def prepare():
    catalog_path = cuts.ART / 'cutout-catalog.json'
    records = json.loads(catalog_path.read_text(encoding='utf-8'))
    specs = {s['id']: s for s in cuts.CUTS}
    selected = [s for s in cuts.CUTS if s['category'] == 'park-furniture' or s['id'] == 'village-winter-timber-cottage']
    folder = cuts.ART / 'public-space-rework'
    archive = folder / 'previous'
    archive.mkdir(parents=True, exist_ok=True)
    replacements = {}
    for spec in selected:
        output = cuts.OUTPUT / (spec['id'] + '.png')
        if output.exists():
            data = output.read_bytes()
            saved = archive / (spec['id'] + '-' + hashlib.sha256(data).hexdigest()[:16] + '.png')
            if not saved.exists():
                saved.write_bytes(data)
        image, bounds, sources = cuts.extract(spec)
        image.save(output)
        replacements[spec['id']] = dict(spec, source_sha256=sources[spec['source']], sources=sources,
            crop=list(bounds), ground_in_cutout=[spec['ground'][0]-bounds[0], spec['ground'][1]-bounds[1]],
            size=list(image.size), output=output.relative_to(cuts.ROOT).as_posix(),
            status='source-pixel cut; independent public-space prop or flat cottage terrain edge')
    result = []
    for record in records:
        if record['id'] in replacements:
            record = replacements.pop(record['id'])
        if specs.get(record['id'], {}).get('runtimeExclusionReason'):
            record['runtimeExclusionReason'] = specs[record['id']]['runtimeExclusionReason']
        result.append(record)
    result.extend(replacements.values())
    catalog_path.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8', newline='\n')
    review = Image.new('RGBA', (1100, 850), (214, 222, 225, 255))
    d = ImageDraw.Draw(review)
    for i, spec in enumerate(selected):
        image = Image.open(cuts.OUTPUT / (spec['id'] + '.png')).convert('RGBA')
        x, y = (i % 3) * 360 + 10, (i // 3) * 420 + 25
        d.text((x,y-20),spec['id'],fill='black')
        scale = 1 if image.height > 200 else 3
        review.alpha_composite(image.resize((image.width*scale,image.height*scale),Image.Resampling.NEAREST),(x,y))
    review.save(folder / 'cutout-review.png')


if __name__ == '__main__':
    prepare()
