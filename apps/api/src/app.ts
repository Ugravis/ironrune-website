import cors, { type FastifyCorsOptions } from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify, { type FastifyInstance } from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { createAdminAuth, type AdminAuthOptions } from "./auth/admin-auth.js";
import type { DatabaseConnection } from "./db/client.js";
import type { AnalyticsOptions } from "./services/analytics.js";
import { adminAuthPlugin } from "./plugins/admin-auth.js";
import { databasePlugin } from "./plugins/database.js";
import { registerDocs } from "./plugins/docs.js";
import { adminRoutes } from "./routes/admin/index.js";
import { analyticsRoutes } from "./routes/analytics.js";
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
  /** Website page-view beacon. Off when omitted. */
  analytics?: AnalyticsOptions;
  /** Override the per-IP limit on the page-view beacon (tests). */
  pageViewRateLimit?: RateLimitOptions;
  /** Behind a reverse proxy: take the client IP from `X-Forwarded-For`. */
  trustProxy?: boolean;
}

/**
 * The WebGL game calls `/v1/game/*` from the cabinet's browser (another origin).
 * Any origin is fine: the cabinet key protects these routes, never a cookie.
 */
const GAME_CORS: FastifyCorsOptions = {
  origin: "*",
  methods: ["GET", "POST", "PATCH"],
  allowedHeaders: ["authorization", "content-type"],
  exposedHeaders: ["retry-after"],
  maxAge: 86_400,
};

export async function buildApp(opts: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: opts.trustProxy ?? false }).withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(helmet);
  const siteCors: FastifyCorsOptions = { origin: opts.corsOrigin ?? false };
  await app.register(cors, {
    delegator: (req, callback) => callback(null, req.url?.startsWith("/v1/game/") ? GAME_CORS : siteCors),
  });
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
    if (opts.analytics) {
      await app.register(analyticsRoutes, {
        prefix: "/v1/analytics",
        ...opts.analytics,
        rateLimit: opts.pageViewRateLimit,
      });
    }
    if (opts.adminAuth) {
      await app.register(adminAuthPlugin, { auth: createAdminAuth(opts.database.db, opts.adminAuth) });
      await app.register(adminRoutes, {
        prefix: "/v1/admin",
        trustedOrigins: opts.adminAuth.trustedOrigins,
        timezone: opts.timezone ?? "Europe/Paris",
      });
      await app.register(invitationRoutes, { prefix: "/v1/invitations", rateLimit: opts.invitationRateLimit });
    }
  }

  return app;
}
