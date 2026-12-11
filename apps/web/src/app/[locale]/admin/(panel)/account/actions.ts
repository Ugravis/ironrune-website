"use server";

import { passwordChangeSchema } from "@ironrune/shared";
import { adminSend } from "@/lib/admin-api";

export type PasswordChangeError = "wrong_password" | "weak" | "same" | "generic";

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ ok: true } | { ok: false; error: PasswordChangeError }> {
  const input = passwordChangeSchema.safeParse({ currentPassword, newPassword });
  if (!input.success) return { ok: false, error: "weak" };
  if (currentPassword === newPassword) return { ok: false, error: "same" };
  const res = await adminSend("POST", "/me/password", input.data);
  if (res.status === 403) return { ok: false, error: "wrong_password" };
  return res.ok ? { ok: true } : { ok: false, error: "generic" };
}
