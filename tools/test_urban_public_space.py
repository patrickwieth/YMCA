import json
import unittest
from PIL import Image
import prepare_urban_source_cuts as cuts


class PublicSpaceTests(unittest.TestCase):
    def test_exact_source_pixels_and_reproducible_cut_masks(self):
        catalog = {a['id']: a for a in json.loads((cuts.ART / 'cutout-catalog.json').read_text())}
        for spec in cuts.CUTS:
            if spec['category'] != 'park-furniture' and spec['id'] != 'village-winter-timber-cottage':
                continue
            expected, bounds, sources = cuts.extract(spec)
            actual = Image.open(cuts.OUTPUT / (spec['id'] + '.png')).convert('RGBA')
            self.assertEqual(expected.tobytes(), actual.tobytes(), spec['id'])
            self.assertEqual(list(bounds), catalog[spec['id']]['crop'])
            self.assertEqual(sources, catalog[spec['id']]['sources'])
            self.assertEqual({p[3] for p in actual.getdata()}, {0, 255})

    def test_cottage_terrain_wall_removed_but_house_and_steps_retained(self):
        spec = next(a for a in cuts.CUTS if a['id'] == 'village-winter-timber-cottage')
        image, bounds, _ = cuts.extract(spec)
        def alpha(x, y):
            return image.getpixel((x-bounds[0], y-bounds[1]))[3] if bounds[0] <= x < bounds[2] and bounds[1] <= y < bounds[3] else 0
        for point in [(128,240),(90,224),(220,218)]:
            self.assertEqual(alpha(*point), 0, f'Raised outer slab remains at {point}')
        for point in [(110,180),(145,190),(170,174),(180,45)]:
            self.assertEqual(alpha(*point), 255, f'House/stairs cropped at {point}')
        self.assertEqual(spec['ground'], [128,188])

    def test_retired_islands_are_explicit_not_silently_deleted(self):
        catalog = {a['id']: a for a in json.loads((cuts.ART / 'cutout-catalog.json').read_text())}
        for id in ['urban-court-green-strip','urban-court-pocket-park','urban-court-small-garden','urban-court-small-seat','urban-court-small-winter-seat','urban-court-small-picnic','urban-court-small-winter-shrubs']:
            self.assertTrue(catalog[id]['runtimeExclusionReason'])
            self.assertTrue((cuts.ROOT / catalog[id]['output']).exists())


if __name__ == '__main__':
    unittest.main()
