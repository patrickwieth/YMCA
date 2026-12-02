"""Add reviewed independent public-space cuts without rebuilding unrelated art."""
import hashlib
import json
from PIL import Image, ImageDraw
import prepare_urban_source_cuts as cuts


def prepare():
    ids = {s['id'] for s in json.loads((cuts.ART / 'source-cuts-batch34.json').read_text())}
    specs = [s for s in cuts.CUTS if s['id'] in ids]
    catalog_path = cuts.ART / 'cutout-catalog.json'
    records = json.loads(catalog_path.read_text(encoding='utf-8'))
    review_dir = cuts.ART / 'space-details'
    archive = review_dir / 'previous'
    archive.mkdir(parents=True, exist_ok=True)
    replacements = {}
    for spec in specs:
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
            status='reviewed independent source-pixel furniture, no ground slab')
        review = Image.new('RGBA', (600, 240), '#d6dfe3')
        ImageDraw.Draw(review).rectangle((300, 0, 599, 239), fill='#303a42')
        large = image.resize((image.width * 4, image.height * 4), Image.Resampling.NEAREST)
        review.alpha_composite(large, (10, 20))
        review.alpha_composite(large, (310, 20))
        review.save(review_dir / (spec['id'] + '.png'))
    for i, record in enumerate(records):
        if record['id'] in replacements:
            records[i] = replacements.pop(record['id'])
    records.extend(replacements.values())
    catalog_path.write_text(json.dumps(records, indent=2) + '\n', encoding='utf-8', newline='\n')
    inventory_path = cuts.ART / 'alpha-audit' / 'inventory.json'
    if inventory_path.exists():
        inventory = [r for r in json.loads(inventory_path.read_text()) if r['id'] not in ids]
        for record in records:
            if record['id'] in ids:
                inventory.append(dict(id=record['id'], category=record['category'], source=record['source'],
                    source_sha256=record['source_sha256'], decision='reviewed independent source cut',
                    notes=record['alpha_review']))
        inventory_path.write_text(json.dumps(inventory, indent=2) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    prepare()
