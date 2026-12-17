# IronRune — website

Public site, admin and API for the IronRune arcade game (Unity / Blender).

## Stack

- `apps/web` — Next.js, Tailwind, next-intl (`/fr`, `/en`)
- `apps/api` — Fastify (TypeScript), Drizzle ORM, PostgreSQL
- `packages/ui` — `@ironrune/ui`: shadcn components, theme, i18n messages
- `packages/shared` — `@ironrune/shared`: zod schemas and types shared by web and api
- pnpm workspaces, Node 22

## Getting started

```bash
nvm use
pnpm install
pnpm dev        # web :3000, api :4000
pnpm verify     # typecheck + lint + test + build (same as CI)
```

Docker (OrbStack): `docker compose up --build`. See `quick-reminders.md`.

API env: copy `apps/api/.env.example` to `apps/api/.env` (needs a Postgres, e.g. `docker compose up -d db`).

Deploy (server, sub-path, backups, cabinets): [`docs/deploy.md`](docs/deploy.md). Game integration: [`docs/game-api-contract.md`](docs/game-api-contract.md), and the brief for the Unity team: [`docs/unity-integration-prompt.md`](docs/unity-integration-prompt.md).

## Conventions

- Workspace packages are consumed as TypeScript sources (`source` export condition; Turbopack alias in `next.config.ts`). Inside `packages/shared`, relative imports use the `.ts` extension (rewritten to `.js` on build).
- shadcn: run `pnpm dlx shadcn@latest add <component>` from `apps/web`; components land in `packages/ui/src/components`.
- UI texts live in `packages/ui/src/messages/{fr,en}.json`. Never hardcode user-facing strings.
- Database: edit `apps/api/src/db/schema`, then `pnpm --filter api db:generate` and `db:migrate`.

## Workflow

- Gitflow: branch from `develop` (`feat/*`, `fix/*`, `chore/*`), PR into `develop`. `main` is release only.
- Conventional Commits, enforced on PR titles.
- `develop` and `main` are protected: PR + passing CI (no approval required).
