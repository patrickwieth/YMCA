"""Persistence checks; actual evacuation/movement is exercised by UrbanOccupationProbe."""
import pathlib
import shutil
import subprocess
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
PATCH = ROOT / 'tools/patches/urban-garrison-exit-control.patch'
FILES = ['engine/OpenRA.Mods.AS/Activities/UnloadGarrison.cs',
         'engine/OpenRA.Mods.AS/Traits/Garrisonable.cs']


class UrbanGarrisonExitTests(unittest.TestCase):
    def test_patch_registered_after_blocked_exit_fix(self):
        patches = (ROOT / 'tools/engine-patches.txt').read_text().splitlines()
        self.assertGreater(patches.index('tools/patches/urban-garrison-exit-control.patch'),
                           patches.index('tools/patches/garrison-blocked-exit.patch'))

    def test_patch_reverse_and_reapply_restores_engine_exactly(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = pathlib.Path(temp)
            for name in FILES:
                dest = folder / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT / name, dest)
            for args in [('-R',), ()]:
                subprocess.run(['git', '-c', 'core.autocrlf=false', 'apply', *args, str(PATCH)], cwd=folder,
                               check=True, capture_output=True)
            for name in FILES:
                self.assertEqual((folder / name).read_bytes(), (ROOT / name).read_bytes())
            # Preparation checks older patches first; this fix must not break
            # detection that the preceding blocked-exit patch is already applied.
            subprocess.run(['git', '-c', 'core.autocrlf=false', 'apply', '--check', '-R',
                            str(ROOT / 'tools/patches/garrison-blocked-exit.patch')],
                           cwd=folder, check=True, capture_output=True)

    def test_retry_is_opt_in_for_urban_civilian_buildings(self):
        self.assertIn('RetryBlockedUnload = false', (ROOT / FILES[1]).read_text())
        self.assertIn('RetryBlockedUnload: true',
                      (ROOT / 'tools/urban-preview/UrbanGarrisons.ts').read_text())


if __name__ == '__main__':
    unittest.main()
