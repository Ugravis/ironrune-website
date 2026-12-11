import {
  type AdminConfig,
  configDefaults,
  configValueSchema,
  GAME_CONFIG_KEYS,
  type GameConfigKey,
  type GameConfigResponse,
  type SiteFeatures,
} from "@ironrune/shared";
import { eq, sql } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { gameConfig, users } from "../db/schema/index.js";

/** Registry defaults overlaid with the admin's values (stored keys outside the registry are kept). */
export async function getGameConfig(db: Database): Promise<GameConfigResponse> {
  const rows = await db.select().from(gameConfig);
  return {
    version: rows.reduce((v, row) => Math.max(v, row.version), 0),
    values: { ...configDefaults(), ...Object.fromEntries(rows.map((row) => [row.key, row.value])) } as GameConfigResponse["values"],
  };
}

export async function getAdminConfig(db: Database): Promise<AdminConfig> {
  const rows = await db
    .select({
      key: gameConfig.key,
      value: gameConfig.value,
      version: gameConfig.version,
      updatedAt: gameConfig.updatedAt,
      updatedBy: users.name,
    })
    .from(gameConfig)
    .leftJoin(users, eq(users.id, gameConfig.updatedBy));
  const stored = new Map(rows.map((row) => [row.key, row]));
  const defaults = configDefaults();

  return {
    version: rows.reduce((v, row) => Math.max(v, row.version), 0),
    items: GAME_CONFIG_KEYS.map((key) => {
      const row = stored.get(key);
      const value = (row?.value as boolean | number | undefined) ?? defaults[key];
      return {
        key,
        value,
        overridden: value !== defaults[key],
        updatedAt: row?.updatedAt.toISOString() ?? null,
        updatedBy: row?.updatedBy ?? null,
      };
    }),
  };
}

export type SetConfigResult = { ok: true } | { ok: false; message: string };

/** Writes one value (a reset writes the default) and bumps the global version. */
export async function setConfigValue(
  db: Database,
  key: GameConfigKey,
  value: unknown,
  adminId: string,
): Promise<SetConfigResult> {
  const parsed = configValueSchema(key).safeParse(value);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid value" };

  const nextVersion = sql`(select coalesce(max(${gameConfig.version}), 0) + 1 from ${gameConfig})`;
  await db
    .insert(gameConfig)
    .values({ key, value: parsed.data, version: nextVersion, updatedBy: adminId })
    .onConflictDoUpdate({
      target: gameConfig.key,
      set: { value: parsed.data, version: nextVersion, updatedBy: adminId, updatedAt: sql`now()` },
    });
  return { ok: true };
}

/** Current value of one key (default when never set). */
export async function getConfigValue(db: Database, key: GameConfigKey): Promise<boolean | number> {
  const [row] = await db.select({ value: gameConfig.value }).from(gameConfig).where(eq(gameConfig.key, key));
  return (row?.value as boolean | number | undefined) ?? configDefaults()[key];
}

/** Website switches. */
export async function getSiteFeatures(db: Database): Promise<SiteFeatures> {
  return { reviews: (await getConfigValue(db, "site.reviews.enabled")) === true };
}
