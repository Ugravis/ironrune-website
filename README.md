# IronRune — website

Public site, admin and API for the IronRune arcade game (Unity / Blender).

## Stack

- `apps/web` — Next.js, Tailwind
- `apps/api` — Fastify (TypeScript)
- `packages/` — shared code (`packages/ui`, to come)
- pnpm workspaces, Node 22

## Getting started

```bash
nvm use
pnpm install
pnpm dev        # web :3000, api :4000
pnpm verify     # typecheck + lint + test + build (same as CI)
```

Docker (OrbStack): `docker compose up --build`. See `quick-reminders.md`.

API env: copy `apps/api/.env.example` to `apps/api/.env`.

## Workflow

- Gitflow: branch from `develop` (`feat/*`, `fix/*`, `chore/*`), PR into `develop`. `main` is release only.
- Conventional Commits, enforced on PR titles.
- `develop` and `main` are protected: PR + passing CI (no approval required).
