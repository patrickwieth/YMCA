"""Apply reviewed source-space alpha masks without rebuilding unrelated catalog entries."""
import hashlib
import json
from PIL import Image, ImageDraw
import prepare_urban_source_cuts as cuts


def prepare():
    masks = json.loads((cuts.ART / 'source-alpha-masks.json').read_text())
    path = cuts.ART / 'cutout-catalog.json'
    records = json.loads(path.read_text())
    specs = {s['id']: s for s in cuts.CUTS}
    folder = cuts.ART / 'alpha-audit'
    archive = folder / 'previous'
    archive.mkdir(parents=True, exist_ok=True)
    existing = {r['id'] for r in records}
    for id in masks:
        if id not in existing:
            records.append(dict(specs[id], output=(cuts.OUTPUT / (id+'.png')).relative_to(cuts.ROOT).as_posix()))
    for record in records:
        if record['id'] not in masks:
            continue
        spec = specs[record['id']]
        output = cuts.ROOT / record['output']
        if output.exists():
            data = output.read_bytes()
            saved = archive / (record['id'] + '-' + hashlib.sha256(data).hexdigest()[:16] + '.png')
            if not saved.exists(): saved.write_bytes(data)
        image, bounds, sources = cuts.extract(spec)
        image.save(output)
        record.update(spec)
        record.update(crop=list(bounds), size=list(image.size), sources=sources,
            source_sha256=sources[spec['source']],
            ground_in_cutout=[spec['ground'][0]-bounds[0], spec['ground'][1]-bounds[1]])
        if 'source_corners' in spec.get('foundation', {}):
            record['foundation'] = dict(spec['foundation'], coordinates='cutout-pixels',
                review=spec['foundation'].get('notes', 'Source-space calibration retained.'),
                corners=[[x-bounds[0], y-bounds[1]] for x,y in spec['foundation']['source_corners']])
        record['status'] = 'source-pixel alpha audit; original RGB and ground anchor preserved'
    path.write_text(json.dumps(records, indent=2)+'\n', encoding='utf-8', newline='\n')
    actor_categories = {'building','building-group','courtyard','courtyard-detail','parked-vehicle','service-vehicle','yard-prop','prop','park-furniture','river-prop'}
    retained_structure = {
        'soviet-oil-pumpjack': 'Actual machinery mounting bed retained, not an unrelated terrain slab.',
        'soviet-factory-walled-yard': 'Actual masonry enclosure walls retained.',
        'soviet-workshop-storage-yard': 'Actual storage-yard enclosure walls retained.',
        'village-winter-timber-cottage': 'Previous cottage slab repair retained; flat irregular snow and real steps preserved.',
        'village-winter-corner-shop': 'Irregular contact snow and real doorstep retained; no raised terrain diamond.',
        'soviet-workshop-winter-brick': 'Irregular contact snow retained; no raised terrain diamond.',
    }
    inventory = [dict(id=r['id'], category=r['category'], source=r['source'], source_sha256=r['source_sha256'],
        decision='reviewed alpha correction' if r['id'] in masks else 'existing cut retained after atlas review',
        notes=masks[r['id']]['notes'] if r['id'] in masks else retained_structure.get(r['id'],'No external slab or backdrop defect identified in the source-cut inventory review.'))
        for r in records if r['category'] in actor_categories and not r.get('runtimeExclusionReason') and r['id'] != 'urban-court-service-yard-wall']
    (folder / 'inventory.json').write_text(json.dumps(inventory,indent=2)+'\n', encoding='utf-8', newline='\n')
    selected = [r for r in records if r['id'] in masks]
    for start in range(0,len(selected),12):
        for name, color in [('light','#d6dfe4'),('dark','#404348')]:
            canvas = Image.new('RGBA',(1280,960),color)
            draw = ImageDraw.Draw(canvas)
            for i, r in enumerate(selected[start:start+12]):
                x,y=i%4*320,i//4*320
                draw.text((x+3,y+3),r['id'],fill='black' if name=='light' else 'white')
                image=Image.open(cuts.ROOT/r['output']).convert('RGBA')
                canvas.alpha_composite(image,(x+(320-image.width)//2,y+25))
            canvas.save(folder/f'{name}-{start//12}.png')


if __name__ == '__main__': prepare()
