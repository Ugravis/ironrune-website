import { eq, sql } from "drizzle-orm";
import type { FastifyReply, FastifyRequest } from "fastify";
import { hashCabinetKey, hashesMatch, parseBearer } from "../auth/cabinet-key.js";
import { cabinets } from "../db/schema/index.js";

export interface AuthenticatedCabinet {
  id: string;
  name: string;
}

declare module "fastify" {
  interface FastifyRequest {
    /** Set by `authenticateCabinet` on `/v1/game/*` routes. */
    cabinet: AuthenticatedCabinet | null;
  }
}

function unauthorized(reply: FastifyReply, message: string) {
  return reply.code(401).send({ statusCode: 401, error: "Unauthorized", message });
}

/** `onRequest` hook: resolves the cabinet from its bearer key and updates `last_seen_at`. */
export async function authenticateCabinet(request: FastifyRequest, reply: FastifyReply) {
  const key = parseBearer(request.headers.authorization);
  if (!key) return unauthorized(reply, "Missing cabinet key");

  const hash = hashCabinetKey(key);
  const [cabinet] = await request.server.database.db
    .update(cabinets)
    .set({ lastSeenAt: sql`now()` })
    .where(eq(cabinets.apiKeyHash, hash))
    .returning({ id: cabinets.id, name: cabinets.name, apiKeyHash: cabinets.apiKeyHash });

  if (!cabinet || !hashesMatch(cabinet.apiKeyHash, hash)) {
    return unauthorized(reply, "Invalid cabinet key");
  }
  request.cabinet = { id: cabinet.id, name: cabinet.name };
}
