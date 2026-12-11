import swagger from "@fastify/swagger";
import scalar from "@scalar/fastify-api-reference";
import type { FastifyInstance } from "fastify";
import { jsonSchemaTransform } from "fastify-type-provider-zod";

export const DOCS_PREFIX = "/docs";

/** OpenAPI spec generated from the route zod schemas, served with Scalar at `/docs`. */
export async function registerDocs(app: FastifyInstance): Promise<void> {
  await app.register(swagger, {
    openapi: {
      info: {
        title: "IronRune API",
        description: "Game ingestion (cabinet) and public read API. See docs/game-api-contract.md.",
        version: "0.1.0",
      },
      components: {
        securitySchemes: {
          cabinetKey: { type: "http", scheme: "bearer", description: "Cabinet API key" },
          adminSession: { type: "apiKey", in: "cookie", name: "ironrune.session_token", description: "Admin session (Better Auth)" },
        },
      },
    },
    transform: jsonSchemaTransform,
  });

  await app.register(async (docs) => {
    // Scalar needs inline scripts: relax helmet's CSP for these routes only.
    docs.addHook("onSend", async (_req, reply) => {
      reply.removeHeader("content-security-policy");
    });
    await docs.register(scalar, { routePrefix: DOCS_PREFIX, logLevel: "warn" });
  });
}
