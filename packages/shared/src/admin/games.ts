import { z } from "zod";
import { clientIdSchema, dateTimeSchema } from "../game/common.ts";
import { eventTypeSchema, levelRunOutcomeSchema, levelSchema, sessionOutcomeSchema } from "../game/enums.ts";
import { ratingSchema } from "../reviews.ts";
import { reviewStatusSchema } from "./moderation.ts";

// Games: `GET /v1/admin/games` (list) and `GET /v1/admin/games/:id` (detail).

export const adminGamesQuerySchema = z.object({
  outcome: z.enum([...sessionOutcomeSchema.options, "in_progress", "all"]).default("all"),
  tag: z
    .string()
    .trim()
    .max(3)
    .transform((v) => v.toUpperCase())
    .optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export type AdminGamesQuery = z.infer<typeof adminGamesQuerySchema>;

/** `GET /v1/admin/games/export`: same filters as the list, every page, as CSV. */
export const adminGamesExportQuerySchema = adminGamesQuerySchema.omit({ page: true });
export type AdminGamesExportQuery = z.infer<typeof adminGamesExportQuerySchema>;

/** Rows in one export, newest first. */
export const MAX_EXPORT_ROWS = 100_000;

export const adminGameSchema = z.object({
  id: clientIdSchema,
  cabinet: z.string(),
  playerTag: z.string().nullable(),
  tagHidden: z.boolean(),
  outcome: sessionOutcomeSchema.nullable(),
  finalScore: z.number().int().nullable(),
  gameVersion: z.string(),
  startedAt: dateTimeSchema,
  endedAt: dateTimeSchema.nullable(),
  durationMs: z.number().nullable(),
  /** Levels reached, in play order. */
  levels: z.array(levelSchema),
});
export type AdminGame = z.infer<typeof adminGameSchema>;

export const adminGamesResponseSchema = z.object({
  items: z.array(adminGameSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  summary: z.object({
    today: z.number().int(),
    inProgress: z.number().int(),
    avgScore: z.number().nullable(),
    avgDurationMs: z.number().nullable(),
  }),
});
export type AdminGamesResponse = z.infer<typeof adminGamesResponseSchema>;

export const adminLevelRunSchema = z.object({
  id: clientIdSchema,
  level: levelSchema,
  outcome: levelRunOutcomeSchema.nullable(),
  score: z.number().int().nullable(),
  durationMs: z.number().int().nullable(),
  damageDealt: z.number().int().nullable(),
  damageTaken: z.number().int().nullable(),
  startedAt: dateTimeSchema,
  endedAt: dateTimeSchema.nullable(),
  kills: z.number().int(),
  /** Top-down path (x, z), thinned to at most `MAX_PATH_POINTS`. */
  path: z.array(z.tuple([z.number(), z.number()])),
});
export type AdminLevelRun = z.infer<typeof adminLevelRunSchema>;

export const MAX_PATH_POINTS = 1500;
export const MAX_DETAIL_EVENTS = 2000;

export const adminGameEventSchema = z.object({
  id: clientIdSchema,
  levelRunId: clientIdSchema,
  tMs: z.number().int(),
  type: eventTypeSchema,
  payload: z.record(z.string(), z.unknown()),
});
export type AdminGameEvent = z.infer<typeof adminGameEventSchema>;

export const adminGameDetailSchema = adminGameSchema.extend({
  runs: z.array(adminLevelRunSchema),
  events: z.array(adminGameEventSchema),
  /** True when the game has more events than `MAX_DETAIL_EVENTS`. */
  eventsTruncated: z.boolean(),
  review: z
    .object({ id: z.uuid(), rating: ratingSchema, body: z.string(), status: reviewStatusSchema })
    .nullable(),
});
export type AdminGameDetail = z.infer<typeof adminGameDetailSchema>;
