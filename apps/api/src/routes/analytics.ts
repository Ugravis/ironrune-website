import rateLimit from "@fastify/rate-limit";
import { errorResponseSchema, pageViewCreateSchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { type AnalyticsOptions, recordPageView } from "../services/analytics.js";
import type { RateLimitOptions } from "./game/index.js";

export const PAGEVIEW_RATE_LIMIT: RateLimitOptions = { max: 120, timeWindow: "1 minute" };

export interface AnalyticsRoutesOptions extends AnalyticsOptions {
  rateLimit?: RateLimitOptions;
}

/** Website traffic beacon, mounted at `/v1/analytics`. Public, no cookie. */
export const analyticsRoutes: FastifyPluginAsyncZod<AnalyticsRoutesOptions> = async (app, opts) => {
  await app.register(rateLimit, opts.rateLimit ?? PAGEVIEW_RATE_LIMIT);

  app.post(
    "/pageview",
    {
      schema: {
        tags: ["public"],
        summary: "Count a website page view (bots and admin pages are ignored)",
        body: pageViewCreateSchema,
        response: { 204: z.null(), 400: errorResponseSchema, 429: errorResponseSchema },
      },
    },
    async (req, reply) => {
      await recordPageView(app.database.db, opts, req.body, {
        ip: req.ip,
        userAgent: req.headers["user-agent"] ?? "",
      });
      return reply.code(204).send(null);
    },
  );
};
