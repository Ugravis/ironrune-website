import { z } from "zod";
import { dateTimeSchema } from "../game/common.ts";
import { type Boss, BOSSES, bossSchema } from "../game/enums.ts";

// Switches and balancing variables: the single source of truth for keys, defaults
// and bounds. Served to the cabinet by `GET /v1/game/config` (defaults merged with
// the admin's overrides), edited from `/v1/admin/config`.

export interface SwitchDef {
  kind: "switch";
  group: SwitchGroup;
  default: boolean;
}

export interface VariableDef {
  kind: "variable";
  group: VariableGroup;
  default: number;
  min: number;
  max: number;
  step: number;
  /** Display unit; `x` marks a multiplier. */
  unit?: "x" | "hp" | "s" | "m" | "pts";
}

export const SWITCH_GROUPS = ["levels", "abilities", "features", "site"] as const;
export type SwitchGroup = (typeof SWITCH_GROUPS)[number];
export const VARIABLE_GROUPS = ["player", "enemies", "bosses", "abilities", "score"] as const;
export type VariableGroup = (typeof VARIABLE_GROUPS)[number];

const multiplier = (group: VariableGroup): VariableDef => ({
  kind: "variable",
  group,
  default: 1,
  min: 0.25,
  max: 3,
  step: 0.05,
  unit: "x",
});
const bossHp = (value: number): VariableDef => ({
  kind: "variable",
  group: "bosses",
  default: value,
  min: 500,
  max: 20000,
  step: 100,
  unit: "hp",
});

export const GAME_CONFIG = {
  // Levels (the lobby cannot be turned off).
  "level.mine.enabled": { kind: "switch", group: "levels", default: true },
  "level.lab.enabled": { kind: "switch", group: "levels", default: true },
  "level.forge.enabled": { kind: "switch", group: "levels", default: true },
  "level.secret.enabled": { kind: "switch", group: "levels", default: true },
  // Abilities (the basic attack is always on).
  "ability.magnetic_pull.enabled": { kind: "switch", group: "abilities", default: true },
  "ability.magnetic_push.enabled": { kind: "switch", group: "abilities", default: true },
  "ability.ultimate.enabled": { kind: "switch", group: "abilities", default: true },
  // Cabinet features.
  "game.tutorial.enabled": { kind: "switch", group: "features", default: true },
  "game.reviewQrCode.enabled": { kind: "switch", group: "features", default: true },
  // Website: enforced by the API, not sent to the game logic.
  "site.reviews.enabled": { kind: "switch", group: "site", default: true },
  "site.reviews.premoderation": { kind: "switch", group: "site", default: false },

  "player.maxHp": { kind: "variable", group: "player", default: 100, min: 50, max: 500, step: 10, unit: "hp" },
  "player.damageMultiplier": multiplier("player"),
  "enemy.hpMultiplier": multiplier("enemies"),
  "enemy.damageMultiplier": multiplier("enemies"),
  "boss.excavator.hp": bossHp(2000),
  "boss.proto_skormr.hp": bossHp(3000),
  "boss.war_robot.hp": bossHp(5000),
  "boss.skatkrormr.hp": bossHp(8000),
  "ability.magnetic.range": { kind: "variable", group: "abilities", default: 8, min: 2, max: 20, step: 0.5, unit: "m" },
  "ability.ultimate.cooldownS": { kind: "variable", group: "abilities", default: 60, min: 10, max: 180, step: 5, unit: "s" },
  "score.killPoints": { kind: "variable", group: "score", default: 100, min: 0, max: 1000, step: 10, unit: "pts" },
  "score.timeBonusMultiplier": { kind: "variable", group: "score", default: 1, min: 0, max: 5, step: 0.1, unit: "x" },
} as const satisfies Record<string, SwitchDef | VariableDef>;

export type GameConfigKey = keyof typeof GAME_CONFIG;
export const GAME_CONFIG_KEYS = Object.keys(GAME_CONFIG) as GameConfigKey[];
export type SwitchKey = { [K in GameConfigKey]: (typeof GAME_CONFIG)[K]["kind"] extends "switch" ? K : never }[GameConfigKey];
export type VariableKey = Exclude<GameConfigKey, SwitchKey>;

export const isGameConfigKey = (key: string): key is GameConfigKey => Object.hasOwn(GAME_CONFIG, key);

export function configDef(key: GameConfigKey): SwitchDef | VariableDef {
  return GAME_CONFIG[key];
}

export function variableDef(key: VariableKey): VariableDef {
  return GAME_CONFIG[key];
}

/** Defaults of every key, as served when the admin changed nothing. */
export function configDefaults(): Record<GameConfigKey, boolean | number> {
  return Object.fromEntries(GAME_CONFIG_KEYS.map((key) => [key, GAME_CONFIG[key].default])) as Record<
    GameConfigKey,
    boolean | number
  >;
}

/** Validates a value for a key: boolean for switches, a number on the step grid for variables. */
export function configValueSchema(key: GameConfigKey) {
  const def = configDef(key);
  if (def.kind === "switch") return z.boolean();
  return z
    .number()
    .min(def.min)
    .max(def.max)
    .refine((v) => Math.abs((v - def.min) / def.step - Math.round((v - def.min) / def.step)) < 1e-6, {
      message: `Expected a multiple of ${def.step}`,
    });
}

export const configKeyParamsSchema = z.object({
  key: z.string().refine(isGameConfigKey, "Unknown config key"),
});

export const configUpdateSchema = z.object({ value: z.union([z.boolean(), z.number()]) });
export type ConfigUpdate = z.infer<typeof configUpdateSchema>;

export const adminConfigEntrySchema = z.object({
  key: z.string(),
  value: z.union([z.boolean(), z.number()]),
  /** False when the value is the registry default. */
  overridden: z.boolean(),
  updatedAt: dateTimeSchema.nullable(),
  updatedBy: z.string().nullable(),
});
export type AdminConfigEntry = z.infer<typeof adminConfigEntrySchema>;

export const adminConfigSchema = z.object({
  version: z.number().int().nonnegative(),
  items: z.array(adminConfigEntrySchema),
});
export type AdminConfig = z.infer<typeof adminConfigSchema>;

/** `GET /v1/bosses/hp`: boss HP set in the admin, public (bestiary fights). */
export const bossHpSchema = z.record(bossSchema, z.number().positive());
export type BossHp = z.infer<typeof bossHpSchema>;

export const bossHpKey = (boss: Boss) => `boss.${boss}.hp` as const satisfies GameConfigKey;

/** Boss HP read from config values, the registry defaults when omitted. */
export function bossHpFrom(values: Record<string, unknown> = configDefaults()): BossHp {
  return Object.fromEntries(BOSSES.map((boss) => [boss, Number(values[bossHpKey(boss)])])) as BossHp;
}

/** `GET /v1/features`: website switches, public. */
export const siteFeaturesSchema = z.object({ reviews: z.boolean() });
export type SiteFeatures = z.infer<typeof siteFeaturesSchema>;
