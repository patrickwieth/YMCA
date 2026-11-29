#!/usr/bin/env python3
"""Deploy ONLY the tournament certificate into nginx's existing file bind mounts.

Keep Certbot's historical archives unchanged. Detach any archive names from the
mounted inode by copying/replacing the archive name, retaining a private hardlink
to the inode nginx already mounts. Updating that hardlink updates the read-only
container bind without restarting/recreating the container. No private PEM output.
"""
import fcntl
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

DOMAIN = 'tournament.crowdcontrol.network'
BASE = Path('/etc/letsencrypt')
LIVE = BASE/'live'/DOMAIN
ARCHIVE = BASE/'archive'/DOMAIN
SERVED = BASE/'ymca-tournament-served'


def run(*args, **kwargs):
    return subprocess.check_output(args, stderr=subprocess.PIPE, **kwargs)


def identity(path):
    st = path.stat()
    return st.st_dev, st.st_ino


def detach_archive(archive, mounted_identity, served):
    """Preserve archive bytes while retaining a writable handle to the bind inode."""
    matches = [p for p in archive.glob('*.pem') if not p.is_symlink() and identity(p) == mounted_identity]
    if served.exists():
        if served.is_symlink():
            raise RuntimeError('Refusing symlink in private served-certificate directory')
        if identity(served) != mounted_identity:
            if not matches:
                raise RuntimeError('Cannot identify mounted certificate inode; no files changed')
            # Container was recreated since the previous deployment and now binds
            # a newer Certbot archive inode. Retarget only our private hardlink.
            served.unlink()
    if not served.exists():
        if not matches:
            raise RuntimeError('Mounted certificate inode is not in the expected lineage')
        os.link(matches[0], served)
    for original in matches:
        before = original.read_bytes()
        fd, name = tempfile.mkstemp(prefix='.ymca-preserve-', dir=str(archive))
        os.close(fd)
        temporary = Path(name)
        try:
            shutil.copy2(original, temporary)
            if hasattr(os, 'chown'):
                st = original.stat()
                os.chown(temporary, st.st_uid, st.st_gid)
            os.replace(temporary, original)
        finally:
            temporary.unlink(missing_ok=True)
        if original.read_bytes() != before or identity(original) == mounted_identity:
            raise RuntimeError('Archive detachment validation failed')
    if identity(served) != mounted_identity:
        raise RuntimeError('Lost mounted inode')
    return served


def write_in_place(path, data):
    with path.open('wb') as output:
        output.write(data)
        output.flush()
        os.fsync(output.fileno())


def main():
    if os.geteuid() != 0:
        raise RuntimeError('Must run as root')
    renewed = os.environ.get('RENEWED_LINEAGE')
    if renewed and Path(renewed) != LIVE:
        return
    with open('/run/lock/ymca-tournament-tls.lock', 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        run('openssl','x509','-in',str(LIVE/'cert.pem'),'-noout','-checkend','86400')
        run('openssl','verify','-purpose','sslserver','-verify_hostname',DOMAIN,
            '-untrusted',str(LIVE/'chain.pem'),str(LIVE/'cert.pem'))
        pub_cert = run('openssl','x509','-in',str(LIVE/'cert.pem'),'-pubkey','-noout')
        pub_key = run('openssl','pkey','-in',str(LIVE/'privkey.pem'),'-pubout')
        if pub_cert != pub_key:
            raise RuntimeError('Certificate and private key do not match')
        if SERVED.is_symlink():
            raise RuntimeError('Refusing symlink for private served-certificate directory')
        SERVED.mkdir(mode=0o700, exist_ok=True)
        os.chmod(SERVED, 0o700)
        changes = []
        for kind in ('fullchain.pem','privkey.pem'):
            target = str(LIVE/kind)
            dev, ino = run('docker','exec','herd','stat','-Lc','%d:%i',target).decode().strip().split(':')
            mounted = (int(dev), int(ino))
            if mounted == identity(LIVE/kind):
                continue  # New/recreated container already sees the current file.
            path = detach_archive(ARCHIVE, mounted, SERVED/kind)
            old, fresh = path.read_bytes(), (LIVE/kind).read_bytes()
            if old != fresh:
                changes.append((path, old, fresh))
        try:
            for path, old, fresh in changes:
                write_in_place(path, fresh)
            run('docker','exec','herd','nginx','-t')
            run('docker','exec','herd','nginx','-s','reload')
        except Exception:
            for path, old, fresh in changes:
                write_in_place(path, old)
            raise
        print('Tournament TLS files validated; nginx gracefully reloaded. No container restart.')
        print('CERT_SHA256',hashlib.sha256((LIVE/'cert.pem').read_bytes()).hexdigest())


if __name__ == '__main__':
    main()
