import type { AuditAction } from "@ironrune/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { recordAudit } from "../services/admin/audit.js";

declare module "fastify" {
  interface FastifyContextConfig {
    /** Admin route whose successful calls are written to the audit log. */
    audit?: AuditAction;
    /** Store the body (query string for a GET) as details (default true; off for secrets). */
    auditBody?: boolean;
  }
  interface FastifyRequest {
    /** Overrides the target guessed from params and body (e.g. an email instead of an id). */
    auditTarget: string | null;
  }
}

type Fields = Record<string, unknown> | undefined;
const field = (source: Fields, ...keys: string[]) => {
  for (const key of keys) if (typeof source?.[key] === "string") return source[key] as string;
  return null;
};

function targetOf(req: FastifyRequest) {
  return (
    req.auditTarget ?? field(req.params as Fields, "key", "tag", "id") ?? field(req.body as Fields, "email", "tag")
  );
}

/**
 * Writes an audit entry for every successful (< 400) response of a route
 * declaring `config.audit`, before the response leaves: a client that got its
 * answer can read the entry. A failed write is logged, never sent to the client.
 */
export function registerAuditHook(app: FastifyInstance) {
  app.decorateRequest("auditTarget", null);
  app.addHook("onSend", async (req, reply, payload) => {
    const { audit, auditBody = true } = req.routeOptions.config;
    if (!audit || !req.admin || reply.statusCode >= 400) return payload;
    // Reads (exports) keep their filters, writes their body.
    const input = req.method === "GET" ? req.query : req.body;
    const details = auditBody && input && typeof input === "object" ? (input as Record<string, unknown>) : null;
    await recordAudit(app.database.db, { admin: req.admin, action: audit, target: targetOf(req), details }).catch(
      (err: unknown) => req.log.error({ err, action: audit }, "audit log write failed"),
    );
    return payload;
  });
}
