"""Exercise the PowerShell test-copy transform without starting/stopping a game."""
import hashlib
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
import zipfile

PS = shutil.which('powershell.exe')
TOOLS = Path(__file__).resolve().parent

@unittest.skipUnless(PS, 'Windows PowerShell required')
class UrbanDebugMapTests(unittest.TestCase):
    def test_debug_copy_preserves_original_and_all_gameplay_payloads(self):
        with tempfile.TemporaryDirectory() as tmp:
            source, dest = Path(tmp)/'source.oramap', Path(tmp)/'debug.oramap'
            payload = {'map.yaml': b'Title: Tactical Urban 4P / Seed 42\nRules: urban-rules.yaml\n',
                       'urban-rules.yaml': b'Player:\n\tUrbanEvacuationOrders:\n',
                       'map.bin': b'unchanged terrain', 'urban-plan.json': b'{"seed":42}',
                       'art/house.png': b'unchanged supplied artwork'}
            with zipfile.ZipFile(source, 'w') as archive:
                for name, data in payload.items(): archive.writestr(name, data)
            before = hashlib.sha256(source.read_bytes()).digest()
            result = subprocess.run([PS, '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
                str(TOOLS/'prepare-urban-debug-map.ps1'), '-SourceMap', str(source),
                '-DestinationMap', str(dest)], capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stdout+result.stderr)
            self.assertEqual(before, hashlib.sha256(source.read_bytes()).digest())
            with zipfile.ZipFile(dest) as archive:
                for name, data in payload.items():
                    if name != 'map.yaml': self.assertEqual(archive.read(name), data)
                yaml = archive.read('map.yaml').decode()
                self.assertIn('Rules: urban-rules.yaml, urban-interactive-debug.yaml\n', yaml)
                self.assertIn('Title: [DEBUG] Tactical Urban', yaml)
                rules = archive.read('urban-interactive-debug.yaml').decode()
                for setting in ['CheckboxEnabled: true', 'CheckboxLocked: true', 'DisableShroud: true',
                                'FogCheckboxEnabled: false', 'ExploredMapCheckboxEnabled: true']:
                    self.assertIn(setting, rules)
                self.assertNotIn('FastBuild:', rules)
                self.assertNotIn('UnlimitedPower:', rules)
            # Refuse reuse, including accidental modification of the original.
            for target in [dest, source]:
                rejected = subprocess.run([PS, '-NoProfile', '-File', str(TOOLS/'prepare-urban-debug-map.ps1'),
                    '-SourceMap', str(source), '-DestinationMap', str(target)], capture_output=True)
                self.assertNotEqual(rejected.returncode, 0)
            self.assertEqual(before, hashlib.sha256(source.read_bytes()).digest())

if __name__ == '__main__': unittest.main()
