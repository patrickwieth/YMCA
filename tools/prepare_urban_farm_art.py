"""Import the five supplied winter assets and build approved NN derivatives only.
Never overwrite an existing supplied source or rebuild unrelated catalog entries.
"""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw
import prepare_urban_source_cuts as cuts

SUPPLIED = Path('E:/SharedShitzens/src/openRA/retrodiffusion/city und village')


def prepare():
    specs = json.loads((cuts.ART / 'source-cuts-batch35.json').read_text())
    folder = cuts.ART / 'outskirts-art'
    (folder / 'native-cuts').mkdir(parents=True, exist_ok=True)
    (folder / 'previous').mkdir(exist_ok=True)
    hashes = dict(cuts.SOURCE_HASHES)
    # Verify everything before importing anything.
    for spec in specs:
        src = SUPPLIED / spec['source']
        # Once imported, the pinned repository copy is sufficient to reproduce
        # derivatives on machines without the user's external source folder.
        if not src.exists():
            src = cuts.SOURCE / spec['source']
        data = src.read_bytes()
        assert hashlib.sha256(data).hexdigest() == spec['source_sha256'], spec['source']
        dest = cuts.SOURCE / spec['source']
        if dest.exists():
            assert dest.read_bytes() == data, 'Never replace a supplied runtime source'
    for spec in specs:
        dest = cuts.SOURCE / spec['source']
        if not dest.exists():
            dest.write_bytes((SUPPLIED / spec['source']).read_bytes())
        hashes[spec['source']] = spec['source_sha256']
    (cuts.ART / 'source-hashes.json').write_text(json.dumps(hashes, indent=2)+'\n', encoding='utf-8', newline='\n')
    cuts.SOURCE_HASHES.update(hashes)
    path = cuts.ART / 'cutout-catalog.json'
    records = json.loads(path.read_text())
    additions = {}
    for spec in specs:
        output = cuts.OUTPUT / (spec['id']+'.png')
        if output.exists():
            data = output.read_bytes()
            archive = folder / 'previous' / (spec['id']+'-'+hashlib.sha256(data).hexdigest()[:16]+'.png')
            if not archive.exists():
                archive.write_bytes(data)
        native, _, _ = cuts.extract({k:v for k,v in spec.items() if k != 'pixel_scale'})
        native.save(folder / 'native-cuts' / (spec['id']+'.png'))
        image, bounds, sources = cuts.extract(spec)
        image.save(output)
        scale = spec['pixel_scale']
        ground = [int((spec['ground'][i]-bounds[i])*scale) for i in range(2)]
        additions[spec['id']] = dict(spec, sources=sources, crop=list(bounds),
            ground_in_cutout=ground, size=list(image.size), output=output.relative_to(cuts.ROOT).as_posix(),
            status='approved nearest-neighbour derivative; original source preserved')
    for i, record in enumerate(records):
        if record['id'] in additions:
            records[i] = additions.pop(record['id'])
    records.extend(additions.values())
    path.write_text(json.dumps(records, indent=2)+'\n', encoding='utf-8', newline='\n')
    for name,color in [('light','#d6dfe3'),('dark','#303b43')]:
        review = Image.new('RGBA',(1200,520),color)
        draw = ImageDraw.Draw(review)
        for i,spec in enumerate(specs):
            image = Image.open(cuts.OUTPUT/(spec['id']+'.png')).convert('RGBA')
            draw.text((i*240+5,5),spec['id'],fill='black' if name=='light' else 'white')
            review.alpha_composite(image,(i*240+5,35))
            review.alpha_composite(image.resize((image.width*2,image.height*2),Image.Resampling.NEAREST),(i*240+5,190))
        review.save(folder/(name+'-review.png'))
    inventory_path=cuts.ART/'alpha-audit'/'inventory.json'
    inventory=json.loads(inventory_path.read_text())
    ids={s['id'] for s in specs}
    inventory=[r for r in inventory if r['id'] not in ids]
    inventory.extend(dict(id=s['id'],category=s['category'],source=s['source'],source_sha256=s['source_sha256'],
        decision='reviewed user-approved nearest-neighbour derivative',notes=s['alpha_review']) for s in specs)
    inventory_path.write_text(json.dumps(inventory,indent=2)+'\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    prepare()
