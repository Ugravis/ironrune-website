import { adminConfigSchema, type AdminConfig, type AdminConfigEntry, type GameConfigKey } from "@ironrune/shared";
import { cache } from "react";
import { adminGet } from "@/lib/admin-api";

/** One fetch per request, shared by the KPI row and the lists. */
export const getAdminConfig = cache(() => adminGet("/config", adminConfigSchema));

export function entriesByKey(config: AdminConfig) {
  return new Map(config.items.map((item) => [item.key as GameConfigKey, item]));
}

/** Most recent write among the given entries. */
export function lastChange(items: AdminConfigEntry[]) {
  return items
    .filter((item) => item.updatedAt)
    .sort((a, b) => (a.updatedAt! < b.updatedAt! ? 1 : -1))[0];
}
