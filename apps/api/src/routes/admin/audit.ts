import { adminAuditQuerySchema, adminAuditResponseSchema } from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { listAudit } from "../../services/admin/audit.js";

export const auditRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/audit",
    {
      schema: { summary: "Admin actions, newest first", querystring: adminAuditQuerySchema, response: { 200: adminAuditResponseSchema } },
    },
    async (req) => listAudit(app.database.db, req.query),
  );
};
