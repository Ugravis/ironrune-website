import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import Fastify, { type FastifyInstance } from "fastify";

export interface AppOptions {
  logger?: boolean;
  corsOrigin?: string | string[];
}

export async function buildApp(opts: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false });

  await app.register(helmet);
  await app.register(cors, { origin: opts.corsOrigin ?? false });

  app.get("/health", async () => ({ status: "ok" }));

  return app;
}
