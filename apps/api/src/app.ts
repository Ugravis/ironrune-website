import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify, { type FastifyInstance } from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { createAdminAuth, type AdminAuthOptions } from "./auth/admin-auth.js";
import type { DatabaseConnection } from "./db/client.js";
import { adminAuthPlugin } from "./plugins/admin-auth.js";
import { databasePlugin } from "./plugins/database.js";
import { registerDocs } from "./plugins/docs.js";
import { adminRoutes } from "./routes/admin/index.js";
import { gameRoutes, type RateLimitOptions } from "./routes/game/index.js";
import { healthRoutes } from "./routes/health.js";
import { invitationRoutes } from "./routes/invitations.js";
import { publicRoutes } from "./routes/public.js";
import { reviewRoutes } from "./routes/reviews.js";

export interface AppOptions {
  logger?: boolean;
  corsOrigin?: string | string[];
  database?: DatabaseConnection;
  /** Serve the OpenAPI spec and the Scalar reference at `/docs`. */
  docs?: boolean;
  /** Override the per-cabinet limit on `/v1/game/*` (tests). */
  gameRateLimit?: RateLimitOptions;
  /** IANA timezone of the venue: leaderboard periods and attendance hours. */
  timezone?: string;
  /** Server-side cache of public reads (default on). */
  publicCache?: boolean;
  /** Override the per-IP limit on `POST /v1/reviews` (tests). */
  reviewRateLimit?: RateLimitOptions;
  /** Admin area (Better Auth). Off when omitted. */
  adminAuth?: AdminAuthOptions;
  /** Override the per-IP limit on `/v1/invitations/*` (tests). */
  invitationRateLimit?: RateLimitOptions;
}

export async function buildApp(opts: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false }).withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(helmet);
  await app.register(cors, { origin: opts.corsOrigin ?? false });
  if (opts.database) {
    await app.register(databasePlugin, { connection: opts.database });
  }
  if (opts.docs) {
    await registerDocs(app);
  }

  await app.register(healthRoutes);
  if (opts.database) {
    await app.register(gameRoutes, { prefix: "/v1/game", rateLimit: opts.gameRateLimit });
    await app.register(publicRoutes, {
      prefix: "/v1",
      timezone: opts.timezone ?? "Europe/Paris",
      cache: opts.publicCache,
    });
    await app.register(reviewRoutes, {
      prefix: "/v1/reviews",
      rateLimit: opts.reviewRateLimit,
      cache: opts.publicCache,
    });
    if (opts.adminAuth) {
      await app.register(adminAuthPlugin, { auth: createAdminAuth(opts.database.db, opts.adminAuth) });
      await app.register(adminRoutes, { prefix: "/v1/admin", trustedOrigins: opts.adminAuth.trustedOrigins });
      await app.register(invitationRoutes, { prefix: "/v1/invitations", rateLimit: opts.invitationRateLimit });
    }
  }

  return app;
}
