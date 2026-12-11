import { errorResponseSchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { requireAdmin } from "../../plugins/admin-auth.js";
import { registerAuditHook } from "../../plugins/audit.js";
import { accountRoutes } from "./accounts.js";
import { auditRoutes } from "./audit.js";
import { configRoutes } from "./config.js";
import { gameRoutes } from "./games.js";
import { heatmapRoutes } from "./heatmap.js";
import { moderationRoutes } from "./moderation.js";
import { statsRoutes } from "./stats.js";
import { trafficRoutes } from "./traffic.js";

export interface AdminRoutesOptions {
  trustedOrigins: string[];
  /** IANA timezone of the venue: reports group by local day. */
  timezone: string;
}

/** Admin API, mounted at `/v1/admin`: every route needs an admin session cookie. */
export const adminRoutes: FastifyPluginAsyncZod<AdminRoutesOptions> = async (app, opts) => {
  app.addHook("onRequest", requireAdmin(opts.trustedOrigins));
  registerAuditHook(app);
  app.addHook("onRoute", (route) => {
    route.schema = {
      tags: ["admin"],
      security: [{ adminSession: [] }],
      ...route.schema,
      response: {
        400: errorResponseSchema,
        401: errorResponseSchema,
        403: errorResponseSchema,
        ...(route.schema?.response as object),
      },
    };
  });

  await app.register(accountRoutes);
  await app.register(trafficRoutes, { timezone: opts.timezone });
  await app.register(statsRoutes, { timezone: opts.timezone });
  await app.register(configRoutes);
  await app.register(moderationRoutes);
  await app.register(gameRoutes, { timezone: opts.timezone });
  await app.register(heatmapRoutes, { timezone: opts.timezone });
  await app.register(auditRoutes);
};
