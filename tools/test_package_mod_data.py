"""Package only versioned working-tree assets; never delete local replay history."""
from pathlib import Path
import subprocess
import tempfile
import unittest
from package_mod_data import copy_mod_data, mod_files


class PackageModDataTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / 'source'
        self.root.mkdir()
        subprocess.run(['git', 'init', '-q', str(self.root)], check=True)
        for name in ['mods/ca/mod.yaml', 'mods/ca/bits/supplied art.png',
                     'mods/ca/maps/retained-archive-0123456789abcdef.oramap',
                     'mods/ca/development-maps/regression.oramap', 'mods/ca-content/mod.yaml']:
            p = self.root / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b'original')
        subprocess.run(['git', '-C', str(self.root), 'add', 'mods'], check=True)
        (self.root / 'mods/ca/bits/supplied art.png').write_bytes(b'working tree replacement')
        self.archive = self.root / 'mods/ca/maps/local-archive-0123456789abcdef.oramap'
        self.archive.write_bytes(b'old replay map')
        (self.root / 'mods/ca/bits/_write_test.tmp').write_text('test')
        self.out = Path(self.temp.name) / 'package/mods'

    def test_only_versioned_working_files_and_engine_common_are_preserved(self):
        common = self.out / 'common/mod.yaml'
        common.parent.mkdir(parents=True)
        common.write_bytes(b'engine data')
        self.assertEqual(copy_mod_data(self.root, self.out), 5)
        self.assertEqual((self.out / 'ca/bits/supplied art.png').read_bytes(), b'working tree replacement')
        self.assertTrue((self.out / 'ca/maps/retained-archive-0123456789abcdef.oramap').is_file())
        self.assertTrue((self.out / 'ca/development-maps/regression.oramap').is_file())
        self.assertFalse((self.out / 'ca/maps' / self.archive.name).exists())
        self.assertFalse((self.out / 'ca/bits/_write_test.tmp').exists())
        self.assertEqual(self.archive.read_bytes(), b'old replay map')
        self.assertEqual(common.read_bytes(), b'engine data')

    def test_rejects_source_overlap_and_stale_destination_without_deleting(self):
        for path in [self.root, self.root / 'mods', self.root / 'mods/ca/copy']:
            with self.assertRaises(ValueError):
                copy_mod_data(self.root, path)
        stale = self.out / 'ca/old.tmp'
        stale.parent.mkdir(parents=True)
        stale.write_bytes(b'keep')
        with self.assertRaisesRegex(ValueError, 'already exists'):
            copy_mod_data(self.root, self.out)
        self.assertEqual(stale.read_bytes(), b'keep')

    def test_missing_tracked_file_fails_before_copy(self):
        (self.root / 'mods/ca/mod.yaml').unlink()
        with self.assertRaisesRegex(ValueError, 'Missing versioned'):
            copy_mod_data(self.root, self.out)
        self.assertFalse(self.out.exists())

    def test_source_without_git_does_not_fall_back_to_copy_everything(self):
        outside = Path(self.temp.name) / 'unversioned'
        outside.mkdir()
        with self.assertRaises(subprocess.CalledProcessError):
            mod_files(outside)

    def test_all_platform_packagers_use_the_allowlist(self):
        repo = Path(__file__).resolve().parents[1]
        for platform in ['windows', 'linux', 'macos']:
            script = (repo / 'packaging' / platform / 'buildpackage.sh').read_text()
            self.assertIn('tools/package_mod_data.py', script)
            self.assertNotIn('mods/"*', script)
