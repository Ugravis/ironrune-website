import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify, { type FastifyInstance } from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import type { DatabaseConnection } from "./db/client.js";
import { databasePlugin } from "./plugins/database.js";
import { registerDocs } from "./plugins/docs.js";
import { gameRoutes, type RateLimitOptions } from "./routes/game/index.js";
import { healthRoutes } from "./routes/health.js";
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
  }

  return app;
}
