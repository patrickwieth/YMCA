import json
import unittest
from collections import deque
from PIL import Image
import prepare_urban_source_cuts as cuts


class AlphaAuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.masks = json.loads((cuts.ART / 'source-alpha-masks.json').read_text())
        cls.raw = {s['id']:s for p in cuts.ART.glob('source-cuts*.json') for s in json.loads(p.read_text())}
        cls.specs = {s['id']:s for s in cuts.CUTS}
        cls.catalog = {s['id']:s for s in json.loads((cuts.ART / 'cutout-catalog.json').read_text())}

    def test_masks_only_remove_alpha_and_preserve_original_source_pixels(self):
        for id in self.masks:
            with self.subTest(id=id):
                old, bounds, _ = cuts.extract(self.raw[id])
                image, cropped, sources = cuts.extract(self.specs[id])
                actual = Image.open(cuts.ROOT / self.catalog[id]['output']).convert('RGBA')
                self.assertEqual(actual.tobytes(), image.tobytes())
                self.assertEqual(list(cropped), self.catalog[id]['crop'])
                self.assertEqual(sources, self.catalog[id]['sources'])
                for y in range(image.height):
                    for x in range(image.width):
                        pixel = image.getpixel((x,y))
                        if not pixel[3]: continue
                        self.assertEqual(pixel[3], 255)
                        self.assertEqual(pixel, old.getpixel((x+cropped[0]-bounds[0], y+cropped[1]-bounds[1])))

    def test_building_anchors_and_occupancy_are_not_changed_by_tighter_alpha_bounds(self):
        for id in self.masks:
            if self.raw[id]['category'] not in ('building','building-group'): continue
            r = self.catalog[id]
            self.assertEqual(r['ground'], self.raw[id]['ground'], id)
            self.assertEqual([r['crop'][i]+r['ground_in_cutout'][i] for i in range(2)], r['ground'])
            old_width = self.masks[id]['reference_crop'][2]-self.masks[id]['reference_crop'][0]
            self.assertEqual(r['footprint_size'], [2,2] if old_width >= 150 else [1,1])

    def test_reported_slabs_and_fountain_ground_corners_are_transparent(self):
        cases = {
            'urban-service-police-minibus':[(80,71),(62,80),(61,84)],
            'soviet-courtyard-apartments-g':[(120,230),(15,170)],
            'soviet-courtyard-apartments-c':[(125,215),(220,169)],
            'soviet-civic-university-a':[(135,232),(15,173)],
            'soviet-civic-service-station':[(125,177),(20,131)],
            'urban-court-small-playcorner':[(64,60),(5,32),(100,32)],
            'urban-court-small-fountain-round':[(64,60),(5,32),(120,32)],
            'urban-court-small-fountain-tiered':[(64,60),(5,32),(120,32)],
        }
        for id, points in cases.items():
            image, bounds, _ = cuts.extract(self.specs[id])
            ox,oy = self.masks[id]['reference_crop'][:2]
            for x,y in points:
                x,y=x+ox-bounds[0],y+oy-bounds[1]
                alpha=image.getpixel((x,y))[3] if 0<=x<image.width and 0<=y<image.height else 0
                self.assertEqual(alpha,0,(id,x,y))

    def test_vehicle_background_speckles_are_not_disconnected_opaque_islands(self):
        for id in ['urban-service-police-minibus','city-minibus-se']:
            im,_,_=cuts.extract(self.specs[id])
            remaining={(x,y) for y in range(im.height) for x in range(im.width) if im.getpixel((x,y))[3]}
            count=0
            while remaining:
                count+=1
                queue=deque([remaining.pop()])
                while queue:
                    x,y=queue.popleft()
                    for dx in (-1,0,1):
                        for dy in (-1,0,1):
                            p=x+dx,y+dy
                            if p in remaining: remaining.remove(p);queue.append(p)
            self.assertEqual(count,1,id)


if __name__ == '__main__': unittest.main()
