"use server";

import { bannedTagCreateSchema, type ReviewStatus } from "@ironrune/shared";
import { adminSend } from "@/lib/admin-api";

export type ModerationResult = { ok: true } | { ok: false; error: "invalid" | "generic" };

const result = (ok: boolean): ModerationResult => (ok ? { ok: true } : { ok: false, error: "generic" });

export async function setReviewStatus(id: string, status: ReviewStatus) {
  return result((await adminSend("PATCH", `/reviews/${encodeURIComponent(id)}`, { status })).ok);
}

export async function deleteReview(id: string) {
  return result((await adminSend("DELETE", `/reviews/${encodeURIComponent(id)}`)).ok);
}

export async function setTagHidden(sessionId: string, hidden: boolean) {
  return result((await adminSend("PATCH", `/sessions/${encodeURIComponent(sessionId)}/tag`, { hidden })).ok);
}

export async function banTag(tag: string): Promise<ModerationResult> {
  const input = bannedTagCreateSchema.safeParse({ tag });
  if (!input.success) return { ok: false, error: "invalid" };
  return result((await adminSend("POST", "/banned-tags", input.data)).ok);
}

export async function unbanTag(tag: string) {
  return result((await adminSend("DELETE", `/banned-tags/${encodeURIComponent(tag)}`)).ok);
}
