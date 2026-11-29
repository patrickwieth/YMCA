import importlib.util
import os
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

PATH = Path(__file__).resolve().parents[1]/'TournamentBot/deploy/tournament-tls-deploy.py'
spec = importlib.util.spec_from_file_location('tls_deploy',PATH)
tls = importlib.util.module_from_spec(spec)
# Pure inode tests also run on the Windows development machine; production lock is Linux.
if os.name == 'nt':
    with patch.dict(sys.modules,{'fcntl':types.ModuleType('fcntl')}):
        spec.loader.exec_module(tls)
else:
    spec.loader.exec_module(tls)


class CertificateBindTests(unittest.TestCase):
    def test_keeps_archive_and_mount_identity(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp); archive=root/'archive'; archive.mkdir()
            old=archive/'fullchain1.pem'; old.write_bytes(b'original certificate')
            mounted=root/'container-bind'; os.link(old,mounted)
            identity=tls.identity(mounted)
            served=tls.detach_archive(archive,identity,root/'served.pem')
            tls.write_in_place(served,b'new certificate')
            self.assertEqual(old.read_bytes(),b'original certificate')
            self.assertEqual(mounted.read_bytes(),b'new certificate')
            self.assertEqual(tls.identity(mounted),identity)
            self.assertNotEqual(tls.identity(old),identity)
            # The next renewal uses the retained hardlink, not a stale archive inode.
            served=tls.detach_archive(archive,identity,root/'served.pem')
            tls.write_in_place(served,b'next certificate')
            self.assertEqual(mounted.read_bytes(),b'next certificate')
            self.assertEqual(old.read_bytes(),b'original certificate')

    def test_handles_container_recreation(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp); archive=root/'archive'; archive.mkdir()
            served=root/'served.pem'; served.write_bytes(b'previous container')
            current=archive/'privkey2.pem'; current.write_bytes(b'current dummy key')
            mount=root/'new-container-bind'; os.link(current,mount)
            result=tls.detach_archive(archive,tls.identity(mount),served)
            tls.write_in_place(result,b'next dummy key')
            self.assertEqual(current.read_bytes(),b'current dummy key')
            self.assertEqual(mount.read_bytes(),b'next dummy key')

    def test_unknown_inode_fails_without_writes(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp); archive=root/'archive'; archive.mkdir()
            old=archive/'fullchain1.pem'; old.write_bytes(b'unchanged')
            served=root/'served.pem'; served.write_bytes(b'also unchanged')
            with self.assertRaises(RuntimeError):
                tls.detach_archive(archive,(-1,-1),served)
            self.assertEqual(old.read_bytes(),b'unchanged')
            self.assertEqual(served.read_bytes(),b'also unchanged')

    def test_recovers_interrupted_detachment(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp); archive=root/'archive'; archive.mkdir()
            old=archive/'fullchain1.pem'; old.write_bytes(b'archive')
            served=root/'served.pem'; os.link(old,served)
            identity=tls.identity(served)
            result=tls.detach_archive(archive,identity,served)
            tls.write_in_place(result,b'fresh')
            self.assertEqual(old.read_bytes(),b'archive')


if __name__=='__main__':
    unittest.main()
