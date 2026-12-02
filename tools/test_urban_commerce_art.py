import hashlib
import unittest
from PIL import Image
import prepare_urban_commerce_art as art


class CommerceArtTests(unittest.TestCase):
    def test_pinned_originals_and_native_density_masks(self):
        for asset, suffix, digest, matte, seeds in art.SPECS:
            with self.subTest(asset=asset):
                path = art.SOURCE / art.source_name(suffix)
                self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), digest)
                original = Image.open(path).convert('RGBA')
                output = Image.open(art.OUTPUT / f'{asset}.png').convert('RGBA')
                self.assertEqual(output.size, (256,256))
                self.assertEqual(output.tobytes(), art.clean(original,matte,seeds).tobytes())
                for before, after in zip(original.getdata(), output.getdata()):
                    self.assertEqual(before[:3], after[:3], 'Never repaint or resample RGB')
                    if after[3] != before[3]:
                        self.assertEqual(after[3], 0)
                        self.assertIn(before[:3], art.MATTE_COLORS[matte])
                self.assertEqual(output.getpixel((0,0))[3], 0)
                self.assertGreater(sum(p[3] == 255 for p in output.getdata()), 15000)

    def test_enclosed_building_material_is_not_globally_keyed_out(self):
        # Original matte colours also occur in roof/facade shading.
        for asset, suffix, _, matte, seeds in art.SPECS:
            original = Image.open(art.SOURCE / art.source_name(suffix)).convert('RGBA')
            output = art.clean(original,matte,seeds)
            self.assertTrue(any(p[:3] == matte and p[3] == 255 for p in output.getdata()), asset)
            for point in seeds:
                self.assertEqual(output.getpixel(point)[3], 0)


if __name__ == '__main__':
    unittest.main()
