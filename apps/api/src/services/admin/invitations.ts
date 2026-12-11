import type {
  Invitation,
  InvitationAccept,
  InvitationCreated,
  InvitationPreview,
  InvitationsResponse,
} from "@ironrune/shared";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { createAdminAccount, type AdminAuth } from "../../auth/admin-auth.js";
import type { Database } from "../../db/client.js";
import { adminInvitations, users } from "../../db/schema/index.js";
import { recordAudit } from "./audit.js";

export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type InvitationRow = typeof adminInvitations.$inferSelect;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function toInvitation(row: InvitationRow): Invitation {
  return {
    id: row.id,
    email: row.email,
    invitedBy: row.invitedBy,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

const pending = () => and(isNull(adminInvitations.acceptedAt), gt(adminInvitations.expiresAt, sql`now()`));

export async function listInvitations(db: Database): Promise<InvitationsResponse> {
  const rows = await db.select().from(adminInvitations).where(pending()).orderBy(desc(adminInvitations.createdAt));
  return { items: rows.map(toInvitation) };
}

export type CreateInvitationResult = { ok: true; invitation: InvitationCreated } | { ok: false; error: "already_admin" };

export async function createInvitation(db: Database, email: string, invitedBy: string): Promise<CreateInvitationResult> {
  const normalized = email.toLowerCase();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, normalized));
  if (existing) return { ok: false, error: "already_admin" };

  const token = randomBytes(32).toString("base64url");
  const [row] = await db
    .insert(adminInvitations)
    .values({
      email: normalized,
      tokenHash: hashToken(token),
      invitedBy,
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    })
    .returning();
  return { ok: true, invitation: { ...toInvitation(row!), token } };
}

export async function revokeInvitation(db: Database, id: string): Promise<boolean> {
  const deleted = await db
    .delete(adminInvitations)
    .where(and(eq(adminInvitations.id, id), isNull(adminInvitations.acceptedAt)))
    .returning({ id: adminInvitations.id });
  return deleted.length > 0;
}

export async function previewInvitation(db: Database, token: string): Promise<InvitationPreview | null> {
  const [row] = await db
    .select()
    .from(adminInvitations)
    .where(and(eq(adminInvitations.tokenHash, hashToken(token)), pending()));
  return row ? { email: row.email, expiresAt: row.expiresAt.toISOString() } : null;
}

export type AcceptInvitationResult = { ok: true; email: string } | { ok: false; error: "invalid" | "already_admin" };

/** Consumes the link (single use) and creates the account. */
export async function acceptInvitation(
  db: Database,
  auth: AdminAuth,
  token: string,
  input: InvitationAccept,
): Promise<AcceptInvitationResult> {
  // Mark as used first: two concurrent accepts cannot both succeed.
  const [row] = await db
    .update(adminInvitations)
    .set({ acceptedAt: sql`now()` })
    .where(and(eq(adminInvitations.tokenHash, hashToken(token)), pending()))
    .returning();
  if (!row) return { ok: false, error: "invalid" };

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, row.email));
  if (existing) return { ok: false, error: "already_admin" };

  const user = await createAdminAccount(auth, { email: row.email, name: input.name, password: input.password });
  await recordAudit(db, { admin: user, action: "admin.join", target: user.email });
  return { ok: true, email: row.email };
}
