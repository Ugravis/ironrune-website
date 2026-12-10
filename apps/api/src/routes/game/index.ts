import rateLimit from "@fastify/rate-limit";
import { errorResponseSchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { authenticateCabinet } from "../../plugins/cabinet-auth.js";
import { ingestionRoutes } from "./ingestion.js";

export interface RateLimitOptions {
  max: number;
  timeWindow: string;
}

export interface GameRoutesOptions {
  rateLimit?: RateLimitOptions;
}

export const GAME_RATE_LIMIT: RateLimitOptions = { max: 1200, timeWindow: "1 minute" };

/** Cabinet-only write API, mounted at `/v1/game`. */
export const gameRoutes: FastifyPluginAsyncZod<GameRoutesOptions> = async (app, opts) => {
  app.decorateRequest("cabinet", null);
  app.addHook("onRequest", authenticateCabinet);
  // After auth (preHandler), so the limit is per cabinet rather than per IP.
  await app.register(rateLimit, {
    ...(opts.rateLimit ?? GAME_RATE_LIMIT),
    hook: "preHandler",
    keyGenerator: (req) => req.cabinet?.id ?? req.ip,
  });

  app.addHook("onRoute", (route) => {
    route.schema = {
      tags: ["game"],
      security: [{ cabinetKey: [] }],
      ...route.schema,
      response: {
        400: errorResponseSchema,
        401: errorResponseSchema,
        429: errorResponseSchema,
        ...(route.schema?.response as object),
      },
    };
  });

  app.get(
    "/whoami",
    {
      schema: {
        summary: "Check the cabinet key",
        response: { 200: z.object({ id: z.uuid(), name: z.string() }) },
      },
    },
    async (req) => req.cabinet!,
  );

  await app.register(ingestionRoutes);
};
