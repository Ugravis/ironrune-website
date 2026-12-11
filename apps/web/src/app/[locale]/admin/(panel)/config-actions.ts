"use server";

import type { GameConfigKey } from "@ironrune/shared";
import { adminSend } from "@/lib/admin-api";

export type ConfigResult = { ok: true } | { ok: false };

export async function setConfigValue(key: GameConfigKey, value: boolean | number): Promise<ConfigResult> {
  const res = await adminSend("PUT", `/config/${encodeURIComponent(key)}`, { value });
  return { ok: res.ok };
}

export async function resetConfigValue(key: GameConfigKey): Promise<ConfigResult> {
  const res = await adminSend("DELETE", `/config/${encodeURIComponent(key)}`);
  return { ok: res.ok };
}
