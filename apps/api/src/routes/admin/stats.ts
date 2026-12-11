import { adminStatsSchema, periodQuerySchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { getAdminStats } from "../../services/admin/stats.js";

export const statsRoutes: FastifyPluginAsyncZod<{ timezone: string }> = async (app, opts) => {
  app.get(
    "/stats",
    {
      schema: {
        summary: "Game metrics over the last N days",
        querystring: periodQuerySchema,
        response: { 200: adminStatsSchema },
      },
    },
    async (req) => getAdminStats(app.database.db, req.query.days, opts.timezone),
  );
};
