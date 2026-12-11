import type { AuditAction } from "@ironrune/shared";
import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./auth.js";

/** One row per admin action. Name and email are copied: the log outlives removed accounts. */
export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: uuid().primaryKey().defaultRandom(),
    adminId: text().references(() => users.id, { onDelete: "set null" }),
    adminName: text().notNull(),
    adminEmail: text().notNull(),
    action: text().$type<AuditAction>().notNull(),
    target: text(),
    details: jsonb().$type<Record<string, unknown>>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_audit_log_created_at_idx").on(t.createdAt.desc())],
);
