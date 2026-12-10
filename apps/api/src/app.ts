import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import type { HealthResponse, ReadinessResponse } from "@ironrune/shared";
import Fastify, { type FastifyInstance } from "fastify";
import type { DatabaseConnection } from "./db/client.js";
import { databasePlugin } from "./plugins/database.js";

export interface AppOptions {
  logger?: boolean;
  corsOrigin?: string | string[];
  database?: DatabaseConnection;
}

export async function buildApp(opts: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false });

  await app.register(helmet);
  await app.register(cors, { origin: opts.corsOrigin ?? false });
  if (opts.database) {
    await app.register(databasePlugin, { connection: opts.database });
  }

  app.get("/health", async (): Promise<HealthResponse> => ({ status: "ok" }));

  app.get("/health/ready", async (_req, reply): Promise<ReadinessResponse> => {
    const databaseUp = app.hasDecorator("database") ? await app.database.ping() : false;
    if (!databaseUp) reply.code(503);
    return {
      status: databaseUp ? "ok" : "degraded",
      checks: { database: databaseUp ? "up" : "down" },
    };
  });

  return app;
}
