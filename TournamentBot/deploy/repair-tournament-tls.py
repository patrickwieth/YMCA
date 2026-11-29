#!/usr/bin/env python3
"""Authorized tournament-only ACME repair; never restart bot/game/proxy containers."""
import datetime
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import sys
import time
import urllib.request

DOMAIN = 'tournament.crowdcontrol.network'
BASE = Path('/etc/letsencrypt')
LIVE = BASE/'live'/DOMAIN


def command(*args):
    return subprocess.check_output(args, stderr=subprocess.PIPE).decode().strip()


def overwrite(path, data):
    # Config is a single-file read-only Docker bind: retain the host inode.
    with path.open('wb') as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())


def main():
    if os.geteuid() != 0 or len(sys.argv) != 2:
        raise RuntimeError('Run as root with path to the reviewed deploy helper')
    os.umask(0o077)
    disk = os.statvfs('/etc/letsencrypt')
    print('DISK_FREE_MIB root=',disk.f_bfree*disk.f_frsize//1048576,
          'unprivileged=',disk.f_bavail*disk.f_frsize//1048576, flush=True)
    if disk.f_bfree*disk.f_frsize < 128*1024*1024:
        raise RuntimeError('Less than 128 MiB root-accessible space; require reviewed space recovery first')
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    backup = Path('/var/backups/ymca-tournament-tls')/stamp
    backup.mkdir(parents=True, mode=0o700)
    os.chmod(backup.parent, 0o700)
    data = json.loads(command('docker','inspect','herd'))[0]
    mounts = {m['Destination']:m for m in data['Mounts']}
    config = Path(mounts['/etc/nginx/conf.d/tournament.conf']['Source'])
    share = Path(mounts['/files']['Source'])
    if not share.is_dir():
        raise RuntimeError('Existing shared webroot directory missing')
    before = command('docker','inspect','--format','{{.Id}} {{.State.StartedAt}}','herd','ymca-tournament-bot')
    old_config = config.read_bytes()
    shutil.copy2(config, backup/'nginx-tournament.conf')
    shutil.copy2(BASE/'renewal'/f'{DOMAIN}.conf', backup/'renewal.conf')
    for kind in ('fullchain.pem','privkey.pem'):
        shutil.copy2((LIVE/kind).resolve(),backup/kind)
        os.chmod(backup/kind,0o600)
    webroot = share/'.ymca-tls-acme'
    if webroot.is_symlink():
        raise RuntimeError('Refusing symlink webroot')
    challenge = webroot/'.well-known/acme-challenge'
    challenge.mkdir(parents=True,exist_ok=True)
    for folder in (webroot,webroot/'.well-known',challenge):
        os.chmod(folder,0o755)
    text = old_config.decode()
    if f'server_name {DOMAIN};' not in text or f'ssl_certificate {LIVE}/fullchain.pem;' not in text:
        raise RuntimeError('Unexpected tournament nginx configuration')
    old, new = 'root /var/www/certbot;', 'root /files/.ymca-tls-acme;'
    if old in text:
        if text.count(old) != 1:
            raise RuntimeError('Ambiguous ACME root')
        text = text.replace(old,new)
    elif text.count(new) != 1:
        raise RuntimeError('No recognized tournament ACME location')
    overwrite(config,text.encode())
    try:
        command('docker','exec','herd','nginx','-t')
        command('docker','exec','herd','nginx','-s','reload')
    except Exception:
        overwrite(config,old_config)
        raise
    token = 'ymca-tls-check-'+secrets.token_hex(12)
    probe = challenge/token
    probe.write_text(token)
    os.chmod(probe,0o644)
    try:
        time.sleep(2)
        for host in ('127.0.0.1',DOMAIN):
            request = urllib.request.Request('http://'+host+'/.well-known/acme-challenge/'+token,
                                             headers={'Host':DOMAIN})
            with urllib.request.urlopen(request, timeout=20) as response:
                if response.status != 200 or response.read().decode() != token:
                    raise RuntimeError('ACME HTTP routing failed')
    finally:
        probe.unlink(missing_ok=True)
    print('Existing nginx serves the tournament ACME webroot successfully.')
    helper = Path('/usr/local/sbin/ymca-tournament-tls-deploy')
    if helper.exists():
        shutil.copy2(helper,backup/'previous-deploy-helper')
    shutil.copyfile(sys.argv[1],helper)
    helper.chmod(0o700)
    hook = BASE/'renewal-hooks/deploy/60-ymca-tournament'
    hook.parent.mkdir(parents=True,exist_ok=True)
    if hook.exists():
        shutil.copy2(hook,backup/'previous-deploy-hook')
    hook.write_text('#!/bin/sh\nset -eu\n[ "${RENEWED_LINEAGE:-}" = "'+str(LIVE)+'" ] || exit 0\nexec '+str(helper)+'\n')
    hook.chmod(0o700)
    result = subprocess.run(['certbot','renew','--cert-name',DOMAIN,'--webroot','-w',str(webroot),
                             '--non-interactive'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    log = backup/'certbot-renew.log'
    log.write_bytes(result.stdout)
    log.chmod(0o600)
    if result.returncode:
        raise RuntimeError('Scoped renewal failed; inspect the private renewal log')
    # Also cover a hook not invoked because a certificate had already renewed.
    command(str(helper))
    renewal = (BASE/'renewal'/f'{DOMAIN}.conf').read_text()
    if 'authenticator = webroot' not in renewal or str(webroot) not in renewal:
        raise RuntimeError('Webroot renewal settings were not persisted')
    service = Path('/etc/systemd/system/ymca-tournament-certificate.service')
    timer = Path('/etc/systemd/system/ymca-tournament-certificate.timer')
    for p in (service,timer):
        if p.exists():
            shutil.copy2(p,backup/p.name)
    service.write_text('[Unit]\nDescription=Renew only the YMCA tournament TLS certificate\nAfter=network-online.target docker.service\nWants=network-online.target\n\n[Service]\nType=oneshot\nUMask=0077\nExecStart=/usr/bin/certbot renew --cert-name '+DOMAIN+' --quiet --no-directory-hooks --deploy-hook '+str(helper)+'\n')
    timer.write_text('[Unit]\nDescription=Twice-daily tournament certificate renewal check\n\n[Timer]\nOnCalendar=*-*-* 03,15:15:00\nRandomizedDelaySec=1800\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n')
    command('systemctl','daemon-reload')
    command('systemctl','enable','--now',timer.name)
    time.sleep(3)
    command('curl','--fail','--silent','--show-error','--output','/dev/null','https://'+DOMAIN+'/tournaments')
    after = command('docker','inspect','--format','{{.Id}} {{.State.StartedAt}}','herd','ymca-tournament-bot')
    if before != after:
        raise RuntimeError('Container identity/start time changed unexpectedly')
    print('Public HTTPS verified. Nginx and bot container IDs/start times unchanged.')
    print(command('openssl','x509','-in',str(LIVE/'cert.pem'),'-noout','-dates','-serial'))
    print(command('systemctl','is-active',timer.name))
    print('Private rollback material is retained under /var/backups/ymca-tournament-tls; never publish it.')


if __name__ == '__main__':
    main()
