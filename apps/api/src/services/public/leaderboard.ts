import type { LeaderboardPeriod, LeaderboardQuery, LeaderboardResponse } from "@ironrune/shared";
import { and, asc, desc, eq, gte, isNotNull, sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import type { Database } from "../../db/client.js";
import { gameSessions, levelRuns } from "../../db/schema/index.js";

/** Start of the current calendar week/month in the venue's timezone, as a SQL expression. */
function periodStart(period: LeaderboardPeriod, timezone: string): SQL | null {
  if (period === "all") return null;
  return sql`(date_trunc(${period}, now() at time zone ${timezone}) at time zone ${timezone})`;
}

function since(column: PgColumn, period: LeaderboardPeriod, timezone: string): SQL | undefined {
  const start = periodStart(period, timezone);
  return start ? gte(column, start) : undefined;
}

/** One entry per game (arcade style): the same tag can appear several times. */
export async function getLeaderboard(
  db: Database,
  { level, period, limit }: LeaderboardQuery,
  timezone: string,
): Promise<LeaderboardResponse> {
  const rows = level
    ? await db
        .select({
          sessionId: gameSessions.id,
          playerTag: gameSessions.playerTag,
          score: levelRuns.score,
          achievedAt: levelRuns.endedAt,
        })
        .from(levelRuns)
        .innerJoin(gameSessions, eq(gameSessions.id, levelRuns.sessionId))
        .where(
          and(
            eq(levelRuns.level, level),
            isNotNull(levelRuns.score),
            isNotNull(levelRuns.endedAt),
            isNotNull(gameSessions.playerTag),
            eq(gameSessions.tagHidden, false),
            since(levelRuns.endedAt, period, timezone),
          ),
        )
        .orderBy(desc(levelRuns.score), asc(levelRuns.endedAt))
        .limit(limit)
    : await db
        .select({
          sessionId: gameSessions.id,
          playerTag: gameSessions.playerTag,
          score: gameSessions.finalScore,
          achievedAt: gameSessions.endedAt,
        })
        .from(gameSessions)
        .where(
          and(
            isNotNull(gameSessions.finalScore),
            isNotNull(gameSessions.endedAt),
            isNotNull(gameSessions.playerTag),
            eq(gameSessions.tagHidden, false),
            since(gameSessions.endedAt, period, timezone),
          ),
        )
        .orderBy(desc(gameSessions.finalScore), asc(gameSessions.endedAt))
        .limit(limit);

  return {
    level: level ?? null,
    period,
    entries: rows.map((row, i) => ({
      rank: i + 1,
      sessionId: row.sessionId,
      playerTag: row.playerTag!,
      score: row.score!,
      achievedAt: row.achievedAt!.toISOString(),
    })),
  };
}
