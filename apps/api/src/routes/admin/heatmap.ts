import { adminHeatmapQuerySchema, adminHeatmapSchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { getHeatmap } from "../../services/admin/heatmap.js";

export const heatmapRoutes: FastifyPluginAsyncZod<{ timezone: string }> = async (app, opts) => {
  app.get(
    "/heatmap",
    {
      schema: {
        summary: "Top-down heatmap of one level, over every game of the period",
        querystring: adminHeatmapQuerySchema,
        response: { 200: adminHeatmapSchema },
      },
    },
    async (req) => getHeatmap(app.database.db, req.query, opts.timezone),
  );
};
