import { healthResponseSchema, readinessResponseSchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";

export const healthRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/health",
    {
      schema: {
        tags: ["health"],
        summary: "Liveness probe",
        response: { 200: healthResponseSchema },
      },
    },
    async () => ({ status: "ok" as const }),
  );

  app.get(
    "/health/ready",
    {
      schema: {
        tags: ["health"],
        summary: "Readiness probe (checks the database)",
        response: { 200: readinessResponseSchema, 503: readinessResponseSchema },
      },
    },
    async (_req, reply) => {
      const databaseUp = app.hasDecorator("database") ? await app.database.ping() : false;
      return reply.code(databaseUp ? 200 : 503).send({
        status: databaseUp ? "ok" : "degraded",
        checks: { database: databaseUp ? "up" : "down" },
      });
    },
  );
};
