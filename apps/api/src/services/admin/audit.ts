import { AUDIT_PAGE_SIZE, type AdminAuditQuery, type AdminAuditResponse, type AuditAction } from "@ironrune/shared";
import { count, desc, like } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { adminAuditLog } from "../../db/schema/index.js";

export interface AuditEntry {
  admin: { id: string; name: string; email: string };
  action: AuditAction;
  target?: string | null;
  details?: Record<string, unknown> | null;
}

export async function recordAudit(db: Database, entry: AuditEntry) {
  await db.insert(adminAuditLog).values({
    adminId: entry.admin.id,
    adminName: entry.admin.name,
    adminEmail: entry.admin.email,
    action: entry.action,
    target: entry.target ?? null,
    details: entry.details ?? null,
  });
}

export async function listAudit(db: Database, query: AdminAuditQuery): Promise<AdminAuditResponse> {
  const where = query.group === "all" ? undefined : like(adminAuditLog.action, `${query.group}.%`);
  const [rows, [total]] = await Promise.all([
    db
      .select()
      .from(adminAuditLog)
      .where(where)
      .orderBy(desc(adminAuditLog.createdAt))
      .limit(AUDIT_PAGE_SIZE)
      .offset((query.page - 1) * AUDIT_PAGE_SIZE),
    db.select({ n: count() }).from(adminAuditLog).where(where),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      adminName: row.adminName,
      adminEmail: row.adminEmail,
      action: row.action,
      target: row.target,
      details: row.details,
      createdAt: row.createdAt.toISOString(),
    })),
    total: total?.n ?? 0,
    page: query.page,
    pageSize: AUDIT_PAGE_SIZE,
  };
}
