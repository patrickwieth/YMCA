"""Approved NN derivatives: source integrity, matte removal and reproducibility."""
import json
import unittest
from PIL import Image
import prepare_urban_source_cuts as cuts


class FarmArtTests(unittest.TestCase):
    def test_only_the_five_approved_assets_are_downsampled(self):
        specs = json.loads((cuts.ART/'source-cuts-batch35.json').read_text())
        approved = {s['id'] for s in specs}
        self.assertEqual(len(approved), 5)
        self.assertEqual({s['id'] for s in cuts.CUTS if s.get('pixel_scale',1) != 1}, approved)
        for spec in specs:
            self.assertEqual(spec['pixel_scale'], .25 if spec['id']=='wooden-roofed-well' else .5)
            self.assertTrue(spec['scale_approval'])

    def test_scaled_cuts_are_exact_nearest_neighbour_of_clean_native_masks(self):
        specs = json.loads((cuts.ART/'source-cuts-batch35.json').read_text())
        for spec in specs:
            with self.subTest(asset=spec['id']):
                native, bounds, _ = cuts.extract({k:v for k,v in spec.items() if k != 'pixel_scale'})
                full, _ = cuts.source_image(spec['source'])
                full.putalpha(0)
                full.paste(native,bounds[:2])
                scaled, scaled_bounds, _ = cuts.extract(spec)
                expected = full.crop(scaled_bounds).resize(scaled.size,Image.Resampling.NEAREST)
                self.assertEqual(scaled.tobytes(),expected.tobytes())
                self.assertEqual(set(scaled.getchannel('A').getdata()),{0,255})
                self.assertEqual(Image.open(cuts.OUTPUT/(spec['id']+'.png')).convert('RGBA').tobytes(),scaled.tobytes())
                self.assertGreater(sum(a>0 for a in scaled.getchannel('A').getdata()),500)
                self.assertFalse(any(r-g>=12 and b-g>=12 and abs(r-b)<50 for r,g,b,a in scaled.getdata() if a))

    def test_shelter_gaps_and_checkerboard_are_transparent_not_recolored(self):
        spec = next(s for s in cuts.CUTS if s['id']=='wooden-firewood-shelter')
        image,bounds,_ = cuts.extract({k:v for k,v in spec.items() if k!='pixel_scale'})
        for x,y in spec['background_seeds']:
            self.assertEqual(image.getpixel((x-bounds[0],y-bounds[1]))[3],0)
        self.assertLess(bounds[3],224, 'No baked checkerboard below the supports')
        # Cross-braces, support posts and stacked logs remain real opaque source art.
        for x,y in [(45,140),(91,160),(145,180),(207,158),(173,153)]:
            self.assertEqual(image.getpixel((x-bounds[0],y-bounds[1]))[3],255)


if __name__ == '__main__':
    unittest.main()
