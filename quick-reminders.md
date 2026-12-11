# Quick reminders

## Run (Docker / OrbStack) — default

Start OrbStack first (`orbctl start`).

```bash
docker compose up --build          # dev, hot reload
docker compose up -d --build       # detached
docker compose logs -f web api     # logs
docker compose down                # stop
```

| Service | URL                          |
| ------- | ---------------------------- |
| Web     | http://localhost:3000        |
| API     | http://localhost:4000        |
| Health  | http://localhost:4000/health |
| Ready   | http://localhost:4000/health/ready (checks DB) |
| API docs | http://localhost:4000/docs (OpenAPI + Scalar, off in prod) |
| Leaderboard | http://localhost:4000/v1/leaderboard?level=forge&period=week |
| Postgres | postgres://ironrune:ironrune@localhost:5432/ironrune |

After changing dependencies: `docker compose up -d --build -V` (`-V` renews the anonymous `node_modules` volumes, otherwise containers keep stale deps).

Prod-like build:

```bash
docker compose -f docker-compose.prod.yml up --build
docker compose -f docker-compose.prod.yml down
```

## Run (without Docker)

```bash
nvm use && pnpm install
pnpm dev          # web :3000 + api :4000
```

## Checks

```bash
pnpm verify                  # typecheck + lint + test + build (= CI)
pnpm --filter api test
pnpm --filter web typecheck
```

## Database (Drizzle)

```bash
docker compose up -d db              # Postgres only (for pnpm dev)
pnpm --filter api db:generate        # SQL migration from src/db/schema (commit drizzle/)
pnpm --filter api db:migrate
pnpm --filter api db:studio
```

The API applies pending migrations itself at startup (dev and prod). DB tests (`pnpm --filter api test`) need Postgres: `docker compose up -d db` (or set `TEST_DATABASE_URL`); each test file uses a throwaway database.

## Cabinets (game API keys)

```bash
pnpm --filter api cabinet:create <name>                         # prints the key once
docker compose exec api pnpm --filter api cabinet:create <name>  # same, inside the dev container
docker compose -f docker-compose.prod.yml exec api node dist/scripts/create-cabinet.js <name>
pnpm --filter api cabinet:list                                  # name, id, games, last seen
pnpm --filter api cabinet:delete <name> --yes                   # deletes the cabinet AND all its games
```

Game routes (`/v1/game/*`) need `Authorization: Bearer <key>`.

Fake games through the real API (no Unity build needed):

```bash
export CABINET_KEY=<key>                     # API_URL defaults to http://localhost:4000
pnpm --filter api simulate -- --sessions 50 --days 30   # backfill the last 30 days
pnpm --filter api simulate -- --sessions 3 --live       # real time (add --speed 10 to go faster)
```

## Admin

| Page | URL |
| ---- | --- |
| Login | http://localhost:3000/fr/admin/login |
| Dashboard | http://localhost:3000/fr/admin |

First admin: set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in a git-ignored root `.env` (read by docker compose) or in `apps/api/.env` (pnpm dev). Created at API startup only when the account does not exist: later password changes are kept.

Other admins: Admin → Team → "Invite an admin" creates a single-use link (7 days) to send by hand. No public sign-up, no email.

Traffic: the public site sends one beacon per page (`POST /v1/analytics/pageview`, no cookie). Bots and headless browsers are ignored. Behind a reverse proxy set `TRUST_PROXY=true` so visitor IPs are right.

Production also needs `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and `SITE_URL` (public https URL) in the root `.env`.

## Deps

```bash
pnpm --filter web add <pkg>
pnpm --filter api add -D <pkg>
docker compose up --build    # rebuild after changing dependencies
```

## Git

```bash
git checkout develop && git pull
git checkout -b feat/<name>
# ... commit (Conventional Commits) ...
git push -u origin feat/<name>
gh pr create --base develop
```
