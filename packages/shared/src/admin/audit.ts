import { z } from "zod";
import { dateTimeSchema } from "../game/common.ts";

// Audit log: what admins did, newest first (`GET /v1/admin/audit`).

export const AUDIT_ACTIONS = [
  "auth.sign_in",
  "auth.password_change",
  "admin.invite",
  "admin.join",
  "admin.remove",
  "invitation.revoke",
  "config.update",
  "config.reset",
  "review.moderate",
  "review.delete",
  "tag.visibility",
  "tag.ban",
  "tag.unban",
  "games.export",
  "games.delete",
] as const;
export const auditActionSchema = z.enum(AUDIT_ACTIONS);
export type AuditAction = z.infer<typeof auditActionSchema>;

/** Filter groups of the audit page: the action prefix (`config`, `tag`…). */
export const AUDIT_GROUPS = ["auth", "admin", "invitation", "config", "review", "tag", "games"] as const;
export type AuditGroup = (typeof AUDIT_GROUPS)[number];

export const AUDIT_PAGE_SIZE = 50;

export const adminAuditQuerySchema = z.object({
  group: z.enum([...AUDIT_GROUPS, "all"]).default("all"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export type AdminAuditQuery = z.infer<typeof adminAuditQuerySchema>;

export const adminAuditEntrySchema = z.object({
  id: z.uuid(),
  /** Name and email when the action was made (kept after the account is removed). */
  adminName: z.string(),
  adminEmail: z.string(),
  action: auditActionSchema,
  /** What the action applies to: config key, tag, email, id… */
  target: z.string().nullable(),
  details: z.record(z.string(), z.unknown()).nullable(),
  createdAt: dateTimeSchema,
});
export type AdminAuditEntry = z.infer<typeof adminAuditEntrySchema>;

export const adminAuditResponseSchema = z.object({
  items: z.array(adminAuditEntrySchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
});
export type AdminAuditResponse = z.infer<typeof adminAuditResponseSchema>;
