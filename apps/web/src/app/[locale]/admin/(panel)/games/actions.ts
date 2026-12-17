"use server";

import { adminSend } from "@/lib/admin-api";

export async function deleteGame(id: string): Promise<{ ok: boolean }> {
  return { ok: (await adminSend("DELETE", `/games/${encodeURIComponent(id)}`)).ok };
}
