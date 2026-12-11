"use server";

import { invitationCreatedSchema, invitationCreateSchema } from "@ironrune/shared";
import { adminSend } from "@/lib/admin-api";

export type TeamError = "already_admin" | "self" | "last_admin" | "invalid" | "generic";
export type TeamResult = { ok: true } | { ok: false; error: TeamError };

export async function inviteAdmin(email: string): Promise<{ ok: true; token: string } | { ok: false; error: TeamError }> {
  const input = invitationCreateSchema.safeParse({ email });
  if (!input.success) return { ok: false, error: "invalid" };
  const res = await adminSend("POST", "/invitations", input.data);
  if (res.status === 409) return { ok: false, error: "already_admin" };
  const created = invitationCreatedSchema.safeParse(res.data);
  return res.ok && created.success ? { ok: true, token: created.data.token } : { ok: false, error: "generic" };
}

export async function revokeInvitation(id: string): Promise<TeamResult> {
  const res = await adminSend("DELETE", `/invitations/${encodeURIComponent(id)}`);
  return res.ok ? { ok: true } : { ok: false, error: "generic" };
}

/** `self` is checked by the caller's UI; a 409 here means the last admin. */
export async function removeAdmin(id: string, isSelf: boolean): Promise<TeamResult> {
  if (isSelf) return { ok: false, error: "self" };
  const res = await adminSend("DELETE", `/admins/${encodeURIComponent(id)}`);
  if (res.status === 409) return { ok: false, error: "last_admin" };
  return res.ok ? { ok: true } : { ok: false, error: "generic" };
}
