import { z } from "zod";

export const LEVELS = ["lobby", "mine", "lab", "forge", "secret"] as const;
export const levelSchema = z.enum(LEVELS);
export type Level = z.infer<typeof levelSchema>;

export const ENEMIES = [
  "surveillance",
  "miner",
  "miner_claw",
  "cutter",
  "intervention",
  "watchman",
  "crawling_hand",
  "spine",
  "slicer",
  "forger",
  "carrier",
  "crusher",
  "founder",
  "guardian_light",
  "guardian_heavy",
] as const;
export const enemySchema = z.enum(ENEMIES);
export type Enemy = z.infer<typeof enemySchema>;

export const BOSSES = ["excavator", "proto_skormr", "war_robot", "skatkrormr"] as const;
export const bossSchema = z.enum(BOSSES);
export type Boss = z.infer<typeof bossSchema>;

/** Anything the player can kill: a regular enemy or a boss. */
export const foeSchema = z.enum([...ENEMIES, ...BOSSES]);
export type Foe = z.infer<typeof foeSchema>;

/** What can hurt or kill the player: a foe or the level itself (lava, fall...). */
export const damageSourceSchema = z.enum([...ENEMIES, ...BOSSES, "environment"]);
export type DamageSource = z.infer<typeof damageSourceSchema>;

export const ABILITIES = ["basic", "magnetic_pull", "magnetic_push", "ultimate"] as const;
export const abilitySchema = z.enum(ABILITIES);
export type Ability = z.infer<typeof abilitySchema>;

export const EVENT_TYPES = [
  "enemy_killed",
  "player_hit",
  "player_died",
  "ability_used",
  "object_thrown",
  "zone_entered",
  "boss_phase",
] as const;
export const eventTypeSchema = z.enum(EVENT_TYPES);
export type EventType = z.infer<typeof eventTypeSchema>;

export const SESSION_OUTCOMES = ["completed", "game_over", "abandoned"] as const;
export const sessionOutcomeSchema = z.enum(SESSION_OUTCOMES);
export type SessionOutcome = z.infer<typeof sessionOutcomeSchema>;

export const LEVEL_RUN_OUTCOMES = ["cleared", "died", "abandoned"] as const;
export const levelRunOutcomeSchema = z.enum(LEVEL_RUN_OUTCOMES);
export type LevelRunOutcome = z.infer<typeof levelRunOutcomeSchema>;

export const CABINET_STATUSES = ["idle", "playing"] as const;
export const cabinetStatusSchema = z.enum(CABINET_STATUSES);
export type CabinetStatus = z.infer<typeof cabinetStatusSchema>;
