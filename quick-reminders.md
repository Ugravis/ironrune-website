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
