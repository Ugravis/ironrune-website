import { z } from "zod";
import { clientIdSchema, dateTimeSchema, playerTagSchema, scoreSchema } from "./common.ts";
import { levelRunOutcomeSchema, levelSchema, sessionOutcomeSchema } from "./enums.ts";

/** `POST /v1/game/sessions`: a game starts on the cabinet. */
export const sessionStartSchema = z.object({
  id: clientIdSchema,
  gameVersion: z.string().min(1).max(32),
  startedAt: dateTimeSchema,
});
export type SessionStart = z.infer<typeof sessionStartSchema>;

/** `PATCH /v1/game/sessions/:id`: the game is over. */
export const sessionEndSchema = z.object({
  /** Null when the player left without entering a tag. */
  playerTag: playerTagSchema.nullable(),
  finalScore: scoreSchema,
  outcome: sessionOutcomeSchema,
  endedAt: dateTimeSchema,
});
export type SessionEnd = z.infer<typeof sessionEndSchema>;

/** `POST /v1/game/sessions/:id/levels`: the player enters a level. */
export const levelRunStartSchema = z.object({
  id: clientIdSchema,
  level: levelSchema,
  startedAt: dateTimeSchema,
});
export type LevelRunStart = z.infer<typeof levelRunStartSchema>;

/** `PATCH /v1/game/level-runs/:id`: the player leaves the level. */
export const levelRunEndSchema = z.object({
  outcome: levelRunOutcomeSchema,
  score: scoreSchema,
  durationMs: z.number().int().nonnegative(),
  damageDealt: z.number().int().nonnegative(),
  damageTaken: z.number().int().nonnegative(),
  endedAt: dateTimeSchema,
});
export type LevelRunEnd = z.infer<typeof levelRunEndSchema>;
