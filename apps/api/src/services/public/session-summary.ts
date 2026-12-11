import { BOSSES, type Boss, type SessionSummary } from "@ironrune/shared";
import { and, asc, count, eq, gt, inArray, isNotNull, sql } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { gameEvents, gameSessions, levelRuns } from "../../db/schema/index.js";

export async function getSessionSummary(db: Database, id: string): Promise<SessionSummary | null> {
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, id));
  if (!session) return null;

  const runs = await db
    .select()
    .from(levelRuns)
    .where(eq(levelRuns.sessionId, id))
    .orderBy(asc(levelRuns.startedAt));

  const runIds = runs.map((r) => r.id);
  const kills = runIds.length
    ? await db
        .select({ levelRunId: gameEvents.levelRunId, enemy: sql<string>`${gameEvents.payload}->>'enemy'` })
        .from(gameEvents)
        .where(and(inArray(gameEvents.levelRunId, runIds), eq(gameEvents.type, "enemy_killed")))
    : [];

  const ranked = session.endedAt && session.playerTag !== null && !session.tagHidden && session.finalScore !== null;
  const [above] = ranked
    ? await db
        .select({ n: count() })
        .from(gameSessions)
        .where(
          and(
            isNotNull(gameSessions.playerTag),
            eq(gameSessions.tagHidden, false),
            isNotNull(gameSessions.endedAt),
            gt(gameSessions.finalScore, session.finalScore!),
          ),
        )
    : [];

  const bosses = new Set(BOSSES as readonly string[]);
  return {
    id: session.id,
    playerTag: session.tagHidden ? null : session.playerTag,
    finalScore: session.finalScore,
    outcome: session.outcome,
    startedAt: session.startedAt.toISOString(),
    endedAt: session.endedAt?.toISOString() ?? null,
    rank: above ? above.n + 1 : null,
    levels: runs.map((run) => ({
      level: run.level,
      outcome: run.outcome,
      score: run.score,
      durationMs: run.durationMs,
      damageDealt: run.damageDealt,
      damageTaken: run.damageTaken,
      kills: kills.filter((k) => k.levelRunId === run.id).length,
    })),
    bossesDefeated: [...new Set(kills.map((k) => k.enemy).filter((e) => bosses.has(e)))] as Boss[],
  };
}
