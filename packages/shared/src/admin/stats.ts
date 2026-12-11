import { z } from "zod";
import { abilitySchema, damageSourceSchema, levelSchema, sessionOutcomeSchema } from "../game/enums.ts";
import { dateTimeSchema } from "../game/common.ts";
import { daySchema } from "./traffic.ts";

// `GET /v1/admin/stats?days=`: game metrics for the admin overview.

const count = z.number().int().nonnegative();

/** A metric over the window and over the window just before it. */
const compared = z.object({ current: z.number(), previous: z.number() });

export const adminStatsSchema = z.object({
  days: z.number().int(),
  totals: z.object({
    games: compared,
    /** Distinct player tags (tags are not identities: an estimate). */
    players: compared,
    /** Mean length of ended games, ms. */
    avgDurationMs: compared,
    /** Completed games / ended games, 0-1. */
    completionRate: compared,
    playTimeMs: count,
    bestScore: z.number().int().nullable(),
  }),
  daily: z.array(z.object({ day: daySchema, games: count, completed: count })),
  outcomes: z.array(z.object({ outcome: sessionOutcomeSchema.nullable(), games: count })),
  /** Per level, in game order: how many runs started, cleared, died, abandoned. */
  levels: z.array(
    z.object({
      level: levelSchema,
      runs: count,
      cleared: count,
      died: count,
      abandoned: count,
      avgDurationMs: z.number().nullable(),
    }),
  ),
  deaths: z.array(z.object({ source: damageSourceSchema, deaths: count })),
  abilities: z.array(z.object({ ability: abilitySchema, uses: count })),
  cabinets: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      online: z.boolean(),
      status: z.enum(["idle", "playing"]),
      lastSeenAt: dateTimeSchema.nullable(),
    }),
  ),
});
export type AdminStats = z.infer<typeof adminStatsSchema>;
