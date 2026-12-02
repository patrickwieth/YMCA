"""Exact source-pixel and native isometric connection tests; not an art approval."""
import json
import unittest
from PIL import Image
import prepare_urban_path_kit as kit


class PathKitTests(unittest.TestCase):
    def test_originals_match_import_inventory(self):
        inventory = json.loads((kit.SOURCES / 'inventory.json').read_text(encoding='utf-8'))
        self.assertEqual(len(inventory['files']), 9)
        for record in inventory['files']:
            self.assertEqual(kit.sha(kit.SOURCES / record['filename']), record['sha256'])

    def test_all_visible_pixels_are_exact_bounded_source_cuts(self):
        for name, style in kit.STYLES.items():
            source = Image.open(kit.SOURCES / style['source']).convert('RGBA')
            for mask in range(16):
                expected, origins = kit.assemble(source, style, mask)
                actual = Image.open(kit.OUTPUT / f'{name}-{mask:02x}.png').convert('RGBA')
                self.assertEqual(actual.tobytes(), expected.tobytes())
                self.assertEqual(set(actual.getchannel('A').getdata()), {0, 255})
                for x, y, sx, sy in origins:
                    self.assertTrue(0 <= sx < 128 and 0 <= sy < 128)
                    self.assertEqual(actual.getpixel((x, y)), source.getpixel((sx, sy)))

    def test_second_direction_is_an_exact_mirror_not_a_redrawn_texture(self):
        for name in kit.STYLES:
            for a, b in [(5, 10), (1, 8), (4, 2)]:
                first = Image.open(kit.OUTPUT / f'{name}-{a:02x}.png').convert('RGBA')
                second = Image.open(kit.OUTPUT / f'{name}-{b:02x}.png').convert('RGBA')
                self.assertEqual(first.transpose(Image.Transpose.FLIP_LEFT_RIGHT).tobytes(), second.tobytes())

    def test_adjoining_tiles_have_no_alpha_cracks_or_double_coverage(self):
        # Full intersection, four corners and multiple T connections in both axes.
        route = {(u, 2) for u in range(5)} | {(2, v) for v in range(5)} | {(u, 4) for u in range(2, 5)} | {(4, v) for v in range(2, 5)}
        for name, style in kit.STYLES.items():
            coverage = {}
            for u, v in route:
                mask = sum(1 << i for i, (du, dv) in enumerate(kit.DIRECTIONS) if (u + du, v + dv) in route)
                tile = Image.open(kit.OUTPUT / f'{name}-{mask:02x}.png').convert('RGBA')
                for y in range(64):
                    for x in range(128):
                        if tile.getpixel((x, y))[3]:
                            p = (320 + (u - v) * 64 + x, (u + v) * 32 + y)
                            self.assertNotIn(p, coverage, 'Overlapping tiles would hide a seam')
                            coverage[p] = True
            # Every mathematical road segment is covered continuously, including
            # its boundary between two diamond cells. No claim about grout phase.
            half = style['width'] / 2
            for x in range(640):
                for y in range(352):
                    u = (x + .5 - 384) / 128 + (y + .5 - 32) / 64
                    v = -(x + .5 - 384) / 128 + (y + .5 - 32) / 64
                    covered = any(abs(u - a) <= half and abs(v - b) <= half or
                        ((a + 1, b) in route and a <= u <= a + 1 and abs(v - b) <= half) or
                        ((a, b + 1) in route and b <= v <= b + 1 and abs(u - a) <= half)
                        for a, b in route)
                    self.assertEqual((x, y) in coverage, covered, (name, x, y))


if __name__ == '__main__':
    unittest.main()
