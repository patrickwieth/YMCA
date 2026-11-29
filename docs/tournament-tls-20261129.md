# Tournament HTTPS repair — 2026-11-29

User authorized fixing only tournament.crowdcontrol.network. No Game release,
application rollout, container restart/recreation or tournament-data change.
Work is isolated on `maintenance/tournament-tls-20261129`; Game/isometric untouched.

## Cause

Public nginx served certificate serial `05C8B1420A3C438FBB06D414BD18F75D725B`,
expired 2026-11-28 13:14:56 UTC. The on-disk certificate was also expired.
Its Certbot lineage used standalone authentication, which could not bind port 80
while nginx was running. The existing generic certbot timer was active, but no
renewal deploy hooks were installed. The documented /var/www/certbot share was
not mounted in the live proxy. Certificate/key mounts were individual read-only
files, so a symlink rotation plus nginx reload alone would also be insufficient.

## Repair applied

Successful maintenance run **46295788753**, source **33f0087b**:

- Private rollback copies of original nginx config, renewal config and PEM files
  stored under `/var/backups/ymca-tournament-tls/`. Never publish this directory.
- Dedicated challenge directory `.ymca-tls-acme` created within the existing host
  share mounted at `/files`; only the tournament ACME root was changed in nginx.
- HTTP challenge routing verified through loopback and the public hostname.
- Renewed only the tournament lineage using webroot authentication. Settings were
  confirmed persisted in its renewal config.
- Installed `/usr/local/sbin/ymca-tournament-tls-deploy` (root-only) and guarded
  `/etc/letsencrypt/renewal-hooks/deploy/60-ymca-tournament`.
- The helper validates certificate hostname, trust, expiry and key match. For
  existing file binds it retains private hardlinks under
  `/etc/letsencrypt/ymca-tournament-served/` to the mounted inodes, detaches archive
  filenames by copying/replacing them with byte-identical originals, then writes
  the renewed pair through the retained links. Archive history is preserved.
  It validates nginx and reloads gracefully; failed validation restores served bytes.
- Installed/enabled `ymca-tournament-certificate.timer` and `.service`: twice-daily
  checks, randomized delay, persistent timer, only the tournament cert-name.
  The existing generic timer and other certificate lineages were not modified.
- Proxy and bot container IDs/start times verified unchanged before/after.

The renewal call included Certbot's own random delay (roughly eight minutes).
This was not a proxy/bot restart or downtime during the repair.

## Verification

- New public certificate serial `06A78A5C0FFEFAF586FE11ECA566C1E79443`:
  - Not before: 2026-11-29 17:41:49 UTC.
  - Expires: **2027-02-27 17:41:48 UTC**.
- Independent HTTPS requests to `/tournaments` returned **200** with certificate
  verification enabled and verification result 0; no `-k`/trust bypass.
- Main crowdcontrol.network also returned 200 with valid TLS; its certificate was
  not renewed or altered by this operation.
- Verification run **46296707106**: persisted webroot, timer active/enabled, scoped
  staging renewal **passed** using `--dry-run --no-directory-hooks
  --no-random-sleep-on-renew`. Live certificate and container start times unchanged.
- Four inode/archive tests passed on Windows and on the Linux maintenance runner,
  covering repeated renewal, container recreation, unknown inode fail-closed and
  interrupted detachment recovery.
- The maintenance workflow now defaults to verification only. Its optional dry_run
  input tests staging renewal; it does not replace the live certificate.

## Separate urgent storage issue — NOT resolved

Root filesystem: approximately 157 GiB total, 151 GiB used, **0 unprivileged free
space**, about 6.1 GiB root-reserved free space at verification. An attempted Git
fetch failed ENOSPC; no application update was performed. The repair instead
transferred only pinned public maintenance scripts through tmpfs.

Read-only size checks found approximately 1.7 GiB downloaded APT package cache and
3.9 GiB system journal. Nothing was deleted: no cache cleanup, journal vacuum,
Docker prune, replay deletion or backup removal. Storage cleanup needs a separate
review; continued fullness can disrupt the bot/server's ordinary writes and future
maintenance. Generic Certbot logs also showed renewal errors for other subdomains;
those configurations were deliberately not changed by this tournament-only repair.
