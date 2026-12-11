# Deployment

Production runs on the school server (`ssh mmi`, Debian, Docker, Apache with Let's Encrypt), under a sub-path:

| | URL |
|---|---|
| Site | https://mmi24c16.mmi-troyes.fr/ironrune |
| Admin | https://mmi24c16.mmi-troyes.fr/ironrune/fr/admin |
| API (game and public routes) | https://mmi24c16.mmi-troyes.fr/ironrune/api/v1/… |

## How it fits together

```
Apache :443 (mmi24c16 vhost, deploy/apache-ironrune.conf)
 ├── /ironrune/api/v1/*  → 127.0.0.1:4300  api (Fastify, strips /ironrune/api)
 └── /ironrune/*         → 127.0.0.1:3300  web (Next.js, basePath /ironrune)
                                              └── /ironrune/api/auth, /ironrune/api/admin: Next route handlers → api
api → db (Postgres 18, Docker volume, not published)
```

- The server has 1 GB of RAM and one CPU: it cannot build the images. `scripts/deploy.sh` builds them on your machine (`linux/amd64`), sends them with `docker save | ssh mmi docker load` and restarts the stack. The server never needs the source code.
- `NEXT_PUBLIC_*` values (site URL, base path, API URL) are compiled into the web image. Changing the domain or the sub-path means a new deploy.
- Memory caps (`mem_limit`: db 192 MB, web and api 256 MB each) and a small Postgres config: the server is shared, IronRune must not starve the other stacks. Apache rules stay inside `<Location /ironrune>`; the deploy script only removes `ironrune-*` images.
- Web and API only listen on the server's loopback. Ports 3000, 3100, 3200, 4000 and 5432 are already used by another stack on the server, hence 3300 / 4300.
- Server files live in `/opt/ironrune`: `docker-compose.prod.yml`, `.env` (secrets, `chmod 600`), `apache-ironrune.conf`, `backup.sh`. Deploys overwrite all of them except `.env`.

## First install (once)

1. Create the folder and the settings:
   ```bash
   ssh mmi 'mkdir -p /opt/ironrune && chmod 700 /opt/ironrune'
   scp deploy/.env.example mmi:/opt/ironrune/.env
   ssh mmi 'chmod 600 /opt/ironrune/.env'
   ```
   Then fill `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32` each), `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `/opt/ironrune/.env`.
2. Deploy: `scripts/deploy.sh` (see below).
3. Apache: in `/etc/apache2/sites-available/001-mmi24c16-le-ssl.conf`, inside `<VirtualHost *:443>`, add:
   ```apache
   Include /opt/ironrune/apache-ironrune.conf
   ```
   Then `apache2ctl configtest && systemctl reload apache2`.
4. Daily database dump (03:30, keeps 7 in `/opt/backups/ironrune`):
   ```bash
   echo '30 3 * * * root /opt/ironrune/backup.sh >> /var/log/ironrune-backup.log 2>&1' > /etc/cron.d/ironrune-backup
   ```
5. Log in to the admin, then remove `ADMIN_PASSWORD` from `.env` if you like: the account is only created when missing.

## Deploy a version

From a clean working tree, usually on the release tag:

```bash
git checkout v0.1.0
scripts/deploy.sh            # version = git describe (v0.1.0); or scripts/deploy.sh <version>
```

The script:

1. builds `ironrune-api:<version>` and `ironrune-web:<version>`;
2. ships them and the server files to `/opt/ironrune`;
3. dumps the database (skipped on the first deploy);
4. sets `IRONRUNE_VERSION` in `.env` and runs `docker compose up -d`; the API applies pending migrations at startup;
5. waits for `/health/ready`, then deletes the images of other versions (the disk is small).

Rollback: `scripts/deploy.sh <older version>` from that tag. Migrations are not rolled back: if the older version cannot run on the newer schema, restore the dump taken just before the deploy (below).

Overrides: `DEPLOY_HOST`, `DEPLOY_DIR`, `SITE_URL`, `BASE_PATH`, `PUBLIC_API_URL`, `DEPLOY_PLATFORM`.

## Day to day

Every command below runs on the server, in `/opt/ironrune`. `dc` stands for `docker compose -f docker-compose.prod.yml`.

| Task | Command |
|---|---|
| Status, logs | `dc ps`, `dc logs -f --tail 100 api web` |
| Restart | `dc restart api` |
| New cabinet (prints the key once) | `dc exec api node dist/scripts/create-cabinet.js <name>` |
| List cabinets | `dc exec api node dist/scripts/list-cabinets.js` |
| Delete a cabinet and all its games | `dc exec api node dist/scripts/delete-cabinet.js <name> --yes` |
| Dump now | `./backup.sh` |
| Restore a dump | `dc exec -T db pg_restore -U ironrune -d ironrune --clean --if-exists < /opt/backups/ironrune/<file>.dump` |
| API reference (OpenAPI) | set `ENABLE_API_DOCS=true` in `.env`, `dc up -d api`, then `ssh -L 4300:127.0.0.1:4300 mmi` and open http://localhost:4300/docs |

## Placeholder games (before the Unity build)

Until the cabinet sends real games, fill the site with simulated ones through the real API, from your machine:

```bash
ssh mmi 'cd /opt/ironrune && docker compose -f docker-compose.prod.yml exec api node dist/scripts/create-cabinet.js simulator'
export API_URL=https://mmi24c16.mmi-troyes.fr/ironrune/api CABINET_KEY=<key>
pnpm --filter api simulate -- --sessions 50 --days 30
```

Before the real launch, delete them all with the `simulator` cabinet: `delete-cabinet.js simulator --yes` (sessions, level runs, events and positions go with it; reviews stay, unlinked from their game).

## Local prod-like run

```bash
BETTER_AUTH_SECRET=$(openssl rand -base64 32) docker compose -f docker-compose.prod.yml up --build
```

Without a `.env`, the stack serves the site at http://localhost:3000 (no sub-path) and the API at http://localhost:4000. To check the sub-path build, set `BASE_PATH=/ironrune` too.
