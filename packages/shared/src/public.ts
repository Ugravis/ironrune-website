import { z } from "zod";
import { clientIdSchema, dateTimeSchema, playerTagSchema, scoreSchema } from "./game/common.ts";
import {
  bossSchema,
  damageSourceSchema,
  levelRunOutcomeSchema,
  levelSchema,
  sessionOutcomeSchema,
} from "./game/enums.ts";

// Public read API (`/v1/*`, no auth), consumed by the website.

export const LEADERBOARD_PERIODS = ["all", "month", "week"] as const;
export const leaderboardPeriodSchema = z.enum(LEADERBOARD_PERIODS);
export type LeaderboardPeriod = z.infer<typeof leaderboardPeriodSchema>;

/** `GET /v1/leaderboard`: global (final score) or per level (level run score). */
export const leaderboardQuerySchema = z.object({
  level: levelSchema.optional(),
  period: leaderboardPeriodSchema.default("all"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;

export const leaderboardEntrySchema = z.object({
  rank: z.number().int().positive(),
  sessionId: clientIdSchema,
  playerTag: playerTagSchema,
  score: scoreSchema,
  achievedAt: dateTimeSchema,
});
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>;

export const leaderboardResponseSchema = z.object({
  level: levelSchema.nullable(),
  period: leaderboardPeriodSchema,
  entries: z.array(leaderboardEntrySchema),
});
export type LeaderboardResponse = z.infer<typeof leaderboardResponseSchema>;

/** `GET /v1/sessions/:id`: public summary of one game (QR code target). */
export const sessionSummarySchema = z.object({
  id: clientIdSchema,
  playerTag: playerTagSchema.nullable(),
  finalScore: scoreSchema.nullable(),
  outcome: sessionOutcomeSchema.nullable(),
  startedAt: dateTimeSchema,
  endedAt: dateTimeSchema.nullable(),
  /** All-time global rank, null while the game is not over or has no tag. */
  rank: z.number().int().positive().nullable(),
  levels: z.array(
    z.object({
      level: levelSchema,
      outcome: levelRunOutcomeSchema.nullable(),
      score: scoreSchema.nullable(),
      durationMs: z.number().int().nonnegative().nullable(),
      damageDealt: z.number().int().nonnegative().nullable(),
      damageTaken: z.number().int().nonnegative().nullable(),
      kills: z.number().int().nonnegative(),
    }),
  ),
  bossesDefeated: z.array(bossSchema),
});
export type SessionSummary = z.infer<typeof sessionSummarySchema>;

/** `GET /v1/stats/overview` */
export const statsOverviewSchema = z.object({
  gamesPlayed: z.number().int().nonnegative(),
  playTimeMs: z.number().int().nonnegative(),
  enemiesKilled: z.number().int().nonnegative(),
  bossesDefeated: z.number().int().nonnegative(),
  bestScore: scoreSchema.nullable(),
  /** What killed players the most. */
  deadliestFoe: z.object({ source: damageSourceSchema, deaths: z.number().int().positive() }).nullable(),
  deadliestLevel: z.object({ level: levelSchema, deaths: z.number().int().positive() }).nullable(),
});
export type StatsOverview = z.infer<typeof statsOverviewSchema>;

/** `GET /v1/cabinet/status` */
export const cabinetStatusResponseSchema = z.object({
  online: z.boolean(),
  playing: z.boolean(),
  lastSeenAt: dateTimeSchema.nullable(),
  attendance: z.object({
    /** Games started per hour of the day (local time), over the last `days` days. */
    days: z.number().int().positive(),
    timezone: z.string(),
    byHour: z.array(z.object({ hour: z.number().int().min(0).max(23), games: z.number().int().nonnegative() })),
  }),
});
export type CabinetStatusResponse = z.infer<typeof cabinetStatusResponseSchema>;
