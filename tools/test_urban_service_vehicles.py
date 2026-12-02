import json
import unittest
from PIL import Image
import prepare_urban_source_cuts as cuts


class ServiceVehiclePixels(unittest.TestCase):
    def test_vehicle_silhouettes_are_transparent_and_preserve_source_pixels(self):
        catalog = {a['id']: a for a in json.loads((cuts.ART / 'cutout-catalog.json').read_text(encoding='utf-8'))}
        for spec in cuts.CUTS:
            if spec['category'] != 'service-vehicle':
                continue
            record = catalog[spec['id']]
            actual = Image.open(cuts.ROOT / record['output']).convert('RGBA')
            expected, bounds, _ = cuts.extract(spec)
            self.assertEqual(actual.tobytes(), expected.tobytes())
            self.assertEqual(actual.getchannel('A').getextrema(), (0, 255), spec['id'])
            self.assertEqual(actual.getpixel((0, 0))[3], 0, 'Opaque generator backdrop must not enter the game')
            source, _ = cuts.source_image(spec['source'])
            for y in range(actual.height):
                for x in range(actual.width):
                    p = actual.getpixel((x, y))
                    if p[3]:
                        self.assertEqual(p, source.getpixel((x + bounds[0], y + bounds[1])))


if __name__ == '__main__':
    unittest.main()
