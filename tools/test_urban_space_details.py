import json
import unittest
from PIL import Image
import prepare_urban_source_cuts as cuts


class SpaceDetailsTests(unittest.TestCase):
    def test_picnic_is_original_pixels_without_ground_or_relocated_parts(self):
        spec = next(s for s in cuts.CUTS if s['id'] == 'urban-court-picnic-table')
        image, bounds, _ = cuts.extract(spec)
        original, _ = cuts.source_image(spec['source'])
        reference = original.crop(bounds)
        self.assertEqual(set(image.getchannel('A').getdata()), {0, 255})
        opaque = 0
        for actual, source in zip(image.getdata(), reference.getdata()):
            if actual[3]:
                self.assertEqual(actual[:3], source[:3])
                self.assertNotEqual(actual[:3], (255, 0, 255))
                opaque += 1
        self.assertGreater(opaque, 500)
        self.assertLess(opaque, image.width * image.height * .8)
        installed = Image.open(cuts.OUTPUT / (spec['id'] + '.png')).convert('RGBA')
        self.assertEqual(installed.tobytes(), image.tobytes())

    def test_old_slab_scene_stays_excluded_and_new_group_has_own_binding(self):
        catalog = {a['id']: a for a in json.loads((cuts.ART / 'cutout-catalog.json').read_text())}
        self.assertTrue(catalog['urban-court-small-picnic']['runtimeExclusionReason'])
        new = catalog['urban-court-picnic-table']
        self.assertNotIn('runtimeExclusionReason', new)
        self.assertEqual(new['site_size'], [1, 1])
        self.assertEqual(new['maxPerMap'], 4)
        self.assertTrue(new['output'].endswith('/urban-court-picnic-table.png'))


if __name__ == '__main__':
    unittest.main()
