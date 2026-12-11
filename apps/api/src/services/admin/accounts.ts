import type { Admin, AdminsResponse } from "@ironrune/shared";
import { asc, count, eq } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { users } from "../../db/schema/index.js";

type UserRow = typeof users.$inferSelect;

export function toAdmin(row: Pick<UserRow, "id" | "name" | "email" | "createdAt">): Admin {
  return { id: row.id, name: row.name, email: row.email, createdAt: row.createdAt.toISOString() };
}

export async function listAdmins(db: Database): Promise<AdminsResponse> {
  const rows = await db.select().from(users).orderBy(asc(users.createdAt));
  return { items: rows.map(toAdmin) };
}

export type RemoveAdminResult = { ok: true } | { ok: false; error: "not_found" | "self" | "last_admin" };

/** Deletes an account and its sessions. Nobody can remove themselves or the last admin. */
export async function removeAdmin(db: Database, id: string, currentAdminId: string): Promise<RemoveAdminResult> {
  if (id === currentAdminId) return { ok: false, error: "self" };
  return db.transaction(async (tx) => {
    const [total] = await tx.select({ n: count() }).from(users);
    if ((total?.n ?? 0) <= 1) return { ok: false, error: "last_admin" } as const;
    const deleted = await tx.delete(users).where(eq(users.id, id)).returning({ id: users.id });
    return deleted.length > 0 ? ({ ok: true } as const) : ({ ok: false, error: "not_found" } as const);
  });
}
