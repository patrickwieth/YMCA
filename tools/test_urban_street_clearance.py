import hashlib
import json
import unittest
import prepare_urban_street_clearance as clearance


class StreetClearanceArtTests(unittest.TestCase):
    def test_registered_contours_match_native_source_pixels(self):
        catalog=json.loads((clearance.ART/'cutout-catalog.json').read_text())
        reports={r['id']:r for r in json.loads((clearance.OUTPUT/'supports.json').read_text())}
        for record in catalog:
            if record['category'] not in ('building','building-group'):
                continue
            with self.subTest(asset=record['id']):
                path=clearance.ROOT/record['output']
                digest=hashlib.sha256(path.read_bytes()).hexdigest()
                image,points,bounds=clearance.measure(record)
                self.assertEqual(digest,reports[record['id']]['image_sha256'])
                self.assertEqual(bounds,record['road_ground_bounds'])
                self.assertEqual(points,reports[record['id']]['support_points'])
                self.assertEqual(digest,hashlib.sha256(path.read_bytes()).hexdigest())
                # At least one real lower pixel must drive every support envelope.
                self.assertTrue(any(image.getpixel((int(x),int(y)))[3]>=128 for x,y in points))


if __name__ == '__main__':
    unittest.main()
