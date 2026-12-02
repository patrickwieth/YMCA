"""Rebuild only reviewed service-vehicle cuts; preserve every other Urban cut."""
import json
from PIL import Image, ImageDraw
import prepare_urban_source_cuts as cuts


def prepare():
    specs = [spec for spec in cuts.CUTS if spec['category'] == 'service-vehicle']
    ids = {s['id'] for s in specs}
    catalog_path = cuts.ART / 'cutout-catalog.json'
    records = [s for s in json.loads(catalog_path.read_text(encoding='utf-8')) if s['id'] not in ids]
    review = Image.new('RGBA', (320 * len(specs), 300), (170, 195, 210, 255))
    for i, spec in enumerate(specs):
        image, bounds, sources = cuts.extract(spec)
        output = cuts.OUTPUT / (spec['id'] + '.png')
        image.save(output)
        records.append(dict(spec, source_sha256=sources[spec['source']], sources=sources,
            crop=list(bounds), ground_in_cutout=[spec['ground'][0] - bounds[0], spec['ground'][1] - bounds[1]],
            size=list(image.size), output=output.relative_to(cuts.ROOT).as_posix(),
            status='source cut; dedicated service parking integration'))
        review.alpha_composite(image.resize((image.width * 2, image.height * 2), Image.Resampling.NEAREST), (i * 320 + 12, 32))
        ImageDraw.Draw(review).text((i * 320 + 12, 10), spec['id'], fill='black')
    catalog_path.write_text(json.dumps(records, indent=2) + '\n', encoding='utf-8', newline='\n')
    folder = cuts.ART / 'service-vehicles'
    folder.mkdir(exist_ok=True)
    review.save(folder / 'cutout-review.png')


if __name__ == '__main__':
    prepare()
