# Debian Docker deployment

This deployment runs the Discord bot and all OpenRA dedicated-server child processes inside one container. Eight host ports (`12400`–`12407`) map one-to-one to the container. Persistent state, match logs, and replays are stored under `deploy/data`.

## Initial installation

```sh
cd ~/src
git clone --branch tournament-bot https://github.com/patrickwieth/YMCA.git YMCA-tournament
cd YMCA-tournament/TournamentBot/deploy
cp .env.example .env
chmod 600 .env
nano .env
./deploy.sh
```

Put the Discord token only in `.env`. This file and `data/` are ignored by Git. The image downloads and compiles the exact OpenRA revision from `mod.config` for Linux, then builds YMCA and the bot.

Follow logs with:

```sh
docker-compose logs -f tournament-bot
```

Update and redeploy with:

```sh
cd ~/src/YMCA-tournament
git pull --ff-only
./TournamentBot/deploy/deploy.sh
```

## Firewall

Allow inbound TCP ports `12400`–`12407`. The join page is deliberately published only on host loopback port `15080`; public access goes through the existing nginx container.

## HTTPS and existing nginx container

The existing `herd` nginx container must:

1. mount `nginx-tournament.conf` into `/etc/nginx/conf.d/tournament.conf`;
2. expose the certificate files under `/etc/letsencrypt` read-only (prefer a directory mount for new deployments; the live controller currently has individual file binds);
3. expose the existing host file share at `/files`; the dedicated ACME webroot is `/files/.ymca-tls-acme` inside nginx;
4. remain attached to the external `cardchain_default` network.

The tournament bot joins this network as `ymca-tournament-bot`, which is the upstream name used by the nginx configuration.

Use the **host-side** path backing `/files`, with `/.ymca-tls-acme` appended, as
Certbot's webroot. The HTTP ACME location must be reachable before issuing/renewing.
Do not use standalone authentication: nginx already owns port 80. Do not stop nginx,
the bot or game servers for certificate renewal.

The live controller was repaired on 2026-11-29. Its lineage now persists webroot
authentication, with a scoped deploy hook and twice-daily systemd timer. See
`../../docs/tournament-tls-20261129.md` for installed paths and verified outcome.

Test and reload nginx:

```sh
docker exec herd nginx -t
docker exec herd nginx -s reload
```

Certificate renewal must update the files **visible inside the container** before
reloading nginx. A reload alone is insufficient for individual file bind mounts:
Certbot rotates symlinks, while Docker keeps the old inode mounted.
`tournament-tls-deploy.py` handles those binds without container recreation and
preserves the original Certbot archive contents. Do not replace it with a bare
reload command until the mounts have actually been migrated to a directory mount.

## Operations

```sh
# Status
docker-compose ps

# Logs
docker-compose logs --tail=200 tournament-bot

# Graceful stop (SIGINT, allowing child servers to be terminated)
docker-compose stop tournament-bot

# Rebuild after an update
./deploy.sh
```

Do not run multiple orchestrator containers against the same `data` directory or port range.
