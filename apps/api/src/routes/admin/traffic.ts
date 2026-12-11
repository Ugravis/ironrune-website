import { periodQuerySchema, trafficReportSchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { getTrafficReport } from "../../services/admin/traffic.js";

export const trafficRoutes: FastifyPluginAsyncZod<{ timezone: string }> = async (app, opts) => {
  app.get(
    "/traffic",
    {
      schema: {
        summary: "Website traffic over the last N days",
        querystring: periodQuerySchema,
        response: { 200: trafficReportSchema },
      },
    },
    async (req) => getTrafficReport(app.database.db, req.query.days, opts.timezone),
  );
};
