import {
  bossHpFrom,
  bossHpSchema,
  cabinetStatusResponseSchema,
  errorResponseSchema,
  idParamsSchema,
  leaderboardQuerySchema,
  leaderboardResponseSchema,
  sessionSummarySchema,
  siteFeaturesSchema,
  statsOverviewSchema,
} from "@ironrune/shared";
import type { FastifyReply } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { TtlCache } from "../lib/ttl-cache.js";
import { getGameConfig, getSiteFeatures } from "../services/game-config.js";
import { getCabinetStatus } from "../services/public/cabinet-status.js";
import { getLeaderboard } from "../services/public/leaderboard.js";
import { getSessionSummary } from "../services/public/session-summary.js";
import { getStatsOverview } from "../services/public/stats.js";

export interface PublicRoutesOptions {
  timezone: string;
  /** Server-side cache; disable it in tests that change data between requests. */
  cache?: boolean;
}

/** Seconds: browser/CDN max-age, also used as the server-side TTL. */
const TTL = { leaderboard: 30, session: 60, stats: 60, status: 10 } as const;

function cacheFor(reply: FastifyReply, seconds: number) {
  reply.header("cache-control", `public, max-age=${seconds}, stale-while-revalidate=${seconds * 2}`);
}

/** Public read API for the website, mounted at `/v1`. No auth. */
export const publicRoutes: FastifyPluginAsyncZod<PublicRoutesOptions> = async (app, opts) => {
  const store = new TtlCache();
  const db = () => app.database.db;
  const cached = <T>(key: string, seconds: number, compute: () => Promise<T>, keep?: (value: T) => boolean) =>
    opts.cache === false ? compute() : store.get(key, seconds * 1000, compute, keep);

  app.addHook("onRoute", (route) => {
    route.schema = { tags: ["public"], ...route.schema };
  });

  app.get(
    "/features",
    { schema: { summary: "Website switches set in the admin", response: { 200: siteFeaturesSchema } } },
    // Not cached: a switch must apply at once.
    async (_req, reply) => {
      reply.header("cache-control", "no-store");
      return getSiteFeatures(db());
    },
  );

  app.get(
    "/bosses/hp",
    { schema: { summary: "Boss HP set in the admin", response: { 200: bossHpSchema } } },
    async (_req, reply) => {
      reply.header("cache-control", "no-store");
      return bossHpFrom((await getGameConfig(db())).values);
    },
  );

  app.get(
    "/leaderboard",
    {
      schema: {
        summary: "Top scores, global or per level",
        querystring: leaderboardQuerySchema,
        response: { 200: leaderboardResponseSchema },
      },
    },
    async (req, reply) => {
      const { level, period, limit } = req.query;
      cacheFor(reply, TTL.leaderboard);
      return cached(`leaderboard:${level ?? "all"}:${period}:${limit}`, TTL.leaderboard, () =>
        getLeaderboard(db(), req.query, opts.timezone),
      );
    },
  );

  app.get(
    "/sessions/:id",
    {
      schema: {
        summary: "Public summary of a game",
        params: idParamsSchema,
        response: { 200: sessionSummarySchema, 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const summary = await cached(
        `session:${req.params.id}`,
        TTL.session,
        () => getSessionSummary(db(), req.params.id),
        // Only ended games are stable: a game scanned from the end-of-game QR code
        // must show its tag and score as soon as the cabinet sends them.
        (found) => found?.endedAt != null,
      );
      if (!summary) {
        return reply.code(404).send({ statusCode: 404, error: "Not Found", message: "Unknown session" });
      }
      if (summary.endedAt) cacheFor(reply, TTL.session);
      else reply.header("cache-control", "no-store");
      return summary;
    },
  );

  app.get(
    "/stats/overview",
    { schema: { summary: "Global game stats", response: { 200: statsOverviewSchema } } },
    async (_req, reply) => {
      cacheFor(reply, TTL.stats);
      return cached("stats:overview", TTL.stats, () => getStatsOverview(db()));
    },
  );

  app.get(
    "/cabinet/status",
    { schema: { summary: "Cabinet online / playing and attendance", response: { 200: cabinetStatusResponseSchema } } },
    async (_req, reply) => {
      cacheFor(reply, TTL.status);
      return cached("cabinet:status", TTL.status, () => getCabinetStatus(db(), opts.timezone));
    },
  );
};
