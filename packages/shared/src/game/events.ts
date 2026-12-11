import { z } from "zod";
import { clientIdSchema, levelTimeSchema, vector3Schema } from "./common.ts";
import { abilitySchema, bossSchema, damageSourceSchema, foeSchema } from "./enums.ts";

export const MAX_EVENTS_PER_BATCH = 500;
export const MAX_POSITIONS_PER_BATCH = 2000;

const eventBase = {
  id: clientIdSchema,
  tMs: levelTimeSchema,
  /** Player position when the event happened, if known. */
  position: vector3Schema.optional(),
};

export const enemyKilledEventSchema = z.object({
  ...eventBase,
  type: z.literal("enemy_killed"),
  enemy: foeSchema,
  ability: abilitySchema,
});

export const playerHitEventSchema = z.object({
  ...eventBase,
  type: z.literal("player_hit"),
  source: damageSourceSchema,
  damage: z.number().int().positive(),
  hpLeft: z.number().int().nonnegative(),
});

export const playerDiedEventSchema = z.object({
  ...eventBase,
  type: z.literal("player_died"),
  killer: damageSourceSchema,
});

export const abilityUsedEventSchema = z.object({
  ...eventBase,
  type: z.literal("ability_used"),
  ability: abilitySchema,
});

export const objectThrownEventSchema = z.object({
  ...eventBase,
  type: z.literal("object_thrown"),
  /** Free-form object name from the game (e.g. `crate`, `rail`). */
  object: z.string().min(1).max(64),
  enemiesHit: z.number().int().nonnegative(),
});

export const zoneEnteredEventSchema = z.object({
  ...eventBase,
  type: z.literal("zone_entered"),
  /** Free-form zone name from the level design (e.g. `balcony`). */
  zone: z.string().min(1).max(64),
});

export const bossPhaseEventSchema = z.object({
  ...eventBase,
  type: z.literal("boss_phase"),
  boss: bossSchema,
  phase: z.number().int().positive(),
});

export const gameEventSchema = z.discriminatedUnion("type", [
  enemyKilledEventSchema,
  playerHitEventSchema,
  playerDiedEventSchema,
  abilityUsedEventSchema,
  objectThrownEventSchema,
  zoneEnteredEventSchema,
  bossPhaseEventSchema,
]);
export type GameEvent = z.infer<typeof gameEventSchema>;

/** `POST /v1/game/level-runs/:id/events` */
export const eventBatchSchema = z.object({
  events: z.array(gameEventSchema).min(1).max(MAX_EVENTS_PER_BATCH),
});
export type EventBatch = z.infer<typeof eventBatchSchema>;

export const positionSampleSchema = vector3Schema.extend({ tMs: levelTimeSchema });
export type PositionSample = z.infer<typeof positionSampleSchema>;

/** `POST /v1/game/level-runs/:id/positions`: ~1 sample per second. */
export const positionBatchSchema = z.object({
  samples: z.array(positionSampleSchema).min(1).max(MAX_POSITIONS_PER_BATCH),
});
export type PositionBatch = z.infer<typeof positionBatchSchema>;
