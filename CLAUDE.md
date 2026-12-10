# Project Guidelines

## Stack & Commands
- Stack: Fastify, Next.js, Tailwind, shadcn/ui, Docker Orbstack.
- PM: pnpm (use `pnpm --filter <app> <cmd>`).
- Shared UI, kits, theme and texts: `packages/ui` (`@ironrune/ui/*`). 
- Strict TS, mobile-first, responsive, skeleton loaders, SOLID principles.
- SEO. 

## Interaction & Git

- Language: French for discussion, English for code/docs/commits.
- Git: Gitflow, Conventional Commits (no AI/Claude mentions). 

## File Inspection & Token Guardrails

- Source code: Max 150 lines per read. If > 150 lines, locate targets via `grep -n` and inspect using `offset`/`limit`.
- Configs/Locks/Data: NEVER read full lockfiles, logs, GeoJSON, GPX, or Docker files. Use `jq`, `yq`, `grep`, `head`, `tail`.
- Tests: Run targeted files only (never full suite) while working. Silence linters (`--quiet`).
- Before every push to a PR: run `pnpm verify` (the same steps as CI: typecheck, full test suite, build) and fix what fails. Never call a failure "pre-existing" without checking CI on `develop`.

## Output Rules

- Output changed lines only (minimal diff style).
- No unrequested architectural overhauls or passive code echoes.

## Task Delegation

Spawn subagents to isolate context, parallelize independent work, or offload bulk mechanical tasks. Don't spawn when the parent needs the reasoning, when synthesis requires holding things together, or when spawn overhead dominates.

Pick the cheapest model that can do the subtask well:

- Haiku: bulk mechanical work, no judgment
- Sonnet: scoped research, code exploration, in-scope synthesis
- Opus: subtasks needing real planning or tradeoffs

If a subagent realizes it needs a higher tier than itself, return to the parent.

Parent owns final output and cross-spawn synthesis. User instructions override.