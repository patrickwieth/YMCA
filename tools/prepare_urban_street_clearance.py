"""Measure source-native lower support contours; never edit supplied artwork.
Road exclusion uses wall bases, plinths, stairs and attached low objects, NOT roof
height. Reviewed foundation corners supplement inferred/hidden back corners.
"""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'art-source/urban-warfare'
OUTPUT = ART / 'street-clearance'


def measure(record):
    image = Image.open(ROOT / record['output']).convert('RGBA')
    gx,gy = record['ground_in_cutout']
    threshold = gy - min(48, image.height*.25)
    points = []
    alpha = image.getchannel('A')
    for x in range(image.width):
        for y in range(image.height-1,-1,-1):
            if alpha.getpixel((x,y)) >= 128:
                if y >= threshold:
                    points.append([x,y])
                break
    points += record.get('foundation',{}).get('corners',[])
    if not points:
        raise ValueError('No lower structural contour: '+record['id'])
    projected = [((x-gx)/128+(y-gy)/64, -(x-gx)/128+(y-gy)/64) for x,y in points]
    # Half-pixel margin protects the complete support pixels, not just centres.
    margin = 1/128
    bounds = [min(u for u,v in projected)-margin,min(v for u,v in projected)-margin,
              max(u for u,v in projected)+margin,max(v for u,v in projected)+margin]
    return image,points,bounds


def prepare(register=False):
    OUTPUT.mkdir(parents=True,exist_ok=True)
    path = ART/'cutout-catalog.json'
    catalog = json.loads(path.read_text())
    reports=[]
    for r in catalog:
        if r['category'] not in ('building','building-group'):
            continue
        image,points,bounds = measure(r)
        reports.append(dict(id=r['id'], image_sha256=hashlib.sha256((ROOT/r['output']).read_bytes()).hexdigest(),
            support_points=points, ground=r['ground_in_cutout'], road_ground_bounds=bounds,
            method='lower source silhouette plus reviewed foundation corners; roofs excluded'))
        if register:
            r['road_ground_bounds']=bounds
    (OUTPUT/'supports.json').write_text(json.dumps(reports,indent=2)+'\n', encoding='utf-8', newline='\n')
    if register:
        path.write_text(json.dumps(catalog,indent=2)+'\n', encoding='utf-8', newline='\n')
    for start in range(0,len(reports),12):
        review=Image.new('RGBA',(1024,870),'#c4cbd0'); draw=ImageDraw.Draw(review)
        for i,entry in enumerate(reports[start:start+12]):
            r=next(r for r in catalog if r['id']==entry['id'])
            image,points,_=measure(r)
            # Native pixels only. These source assets fit the review cells.
            x=i%4*256; y=i//4*290
            review.alpha_composite(image,(x,y+25))
            draw.text((x+3,y+3),r['id'],fill='black')
            for px,py in points: draw.point((x+px,y+25+py),fill='#e52424')
            gx,gy=entry['ground'];draw.line((x+gx-3,y+gy+25,x+gx+3,y+gy+25),fill='#1769ff')
        review.save(OUTPUT/f'supports-{start//12}.png')
    return reports


if __name__ == '__main__':
    import sys
    print(len(prepare('--register' in sys.argv)),'building contours measured; originals unchanged')
