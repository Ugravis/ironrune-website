# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
RUN --mount=type=cache,target=/pnpm/store pnpm install --frozen-lockfile

FROM deps AS dev
WORKDIR /app/apps/api
EXPOSE 4000
CMD ["pnpm", "dev"]

FROM deps AS build
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @ironrune/shared build && pnpm --filter api build && pnpm --filter api deploy --prod --legacy /out
# better-auth lists Next, React and drizzle-kit as optional peers: pnpm links the workspace copies (~350 MB). The API never loads them.
RUN cd /out/node_modules/.pnpm && rm -rf next@* @next+* react-dom@* drizzle-kit@* esbuild@* @esbuild+* @esbuild-kit+* lightningcss* @img+* sharp@*

FROM node:22-alpine AS prod
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/node_modules node_modules
COPY --from=build /app/apps/api/dist dist
COPY --from=build /app/apps/api/drizzle drizzle
COPY --from=build /app/apps/api/package.json .
USER node
EXPOSE 4000
CMD ["node", "dist/index.js"]
