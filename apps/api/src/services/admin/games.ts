import {
  type AdminGame,
  type AdminGameDetail,
  type AdminGamesExportQuery,
  type AdminGamesQuery,
  type AdminGamesResponse,
  type EventType,
  type Level,
  MAX_DETAIL_EVENTS,
  MAX_EXPORT_ROWS,
  MAX_PATH_POINTS,
  PAGE_SIZE,
} from "@ironrune/shared";
import { and, asc, count, desc, eq, inArray, isNull, like, sql, type SQL } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { toCsv } from "../../lib/csv.js";
import { cabinets, gameEvents, gameSessions, levelRuns, reviews } from "../../db/schema/index.js";
import { num, type Row } from "./period.js";

const POINTS_PER_STAR = 2;

const gameColumns = {
  id: gameSessions.id,
  cabinet: cabinets.name,
  playerTag: gameSessions.playerTag,
  tagHidden: gameSessions.tagHidden,
  outcome: gameSessions.outcome,
  finalScore: gameSessions.finalScore,
  gameVersion: gameSessions.gameVersion,
  startedAt: gameSessions.startedAt,
  endedAt: gameSessions.endedAt,
  levels: sql<Level[]>`coalesce((select array_agg(${levelRuns.level} order by ${levelRuns.startedAt}) from ${levelRuns} where ${levelRuns.sessionId} = ${gameSessions.id}), '{}')`,
};

type GameRow = { [K in keyof typeof gameColumns]: unknown } & {
  id: string;
  cabinet: string;
  startedAt: Date;
  endedAt: Date | null;
};

function toGame(row: GameRow): AdminGame {
  return {
    id: row.id,
    cabinet: row.cabinet,
    playerTag: row.playerTag as string | null,
    tagHidden: row.tagHidden as boolean,
    outcome: row.outcome as AdminGame["outcome"],
    finalScore: row.finalScore as number | null,
    gameVersion: row.gameVersion as string,
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
    durationMs: row.endedAt ? row.endedAt.getTime() - row.startedAt.getTime() : null,
    levels: row.levels as Level[],
  };
}

function gameFilters(query: AdminGamesExportQuery): SQL | undefined {
  const filters: SQL[] = [];
  if (query.outcome === "in_progress") filters.push(isNull(gameSessions.endedAt));
  else if (query.outcome !== "all") filters.push(eq(gameSessions.outcome, query.outcome));
  if (query.tag) filters.push(like(gameSessions.playerTag, `${query.tag}%`));
  return filters.length ? and(...filters) : undefined;
}

export async function listAdminGames(db: Database, query: AdminGamesQuery, timezone: string): Promise<AdminGamesResponse> {
  const where = gameFilters(query);

  const [rows, [total], [summary]] = await Promise.all([
    db
      .select(gameColumns)
      .from(gameSessions)
      .innerJoin(cabinets, eq(cabinets.id, gameSessions.cabinetId))
      .where(where)
      .orderBy(desc(gameSessions.startedAt))
      .limit(PAGE_SIZE)
      .offset((query.page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(gameSessions).where(where),
    db.execute<Row>(sql`
      select
        count(*) filter (where started_at >= (date_trunc('day', now() at time zone ${timezone}) at time zone ${timezone})) as today,
        count(*) filter (where ended_at is null) as in_progress,
        avg(final_score) filter (where ended_at is not null) as avg_score,
        avg(extract(epoch from (ended_at - started_at)) * 1000) filter (where ended_at is not null) as avg_duration
      from game_sessions
    `),
  ]);

  return {
    items: rows.map((row) => toGame(row as GameRow)),
    total: total?.n ?? 0,
    page: query.page,
    pageSize: PAGE_SIZE,
    summary: {
      today: num(summary?.today),
      inProgress: num(summary?.in_progress),
      avgScore: summary?.avg_score == null ? null : Math.round(num(summary.avg_score)),
      avgDurationMs: summary?.avg_duration == null ? null : num(summary.avg_duration),
    },
  };
}

const EXPORT_HEADER = [
  "id",
  "started_at",
  "ended_at",
  "duration_s",
  "cabinet",
  "player_tag",
  "tag_hidden",
  "outcome",
  "final_score",
  "game_version",
  "levels",
];

/** Filtered games, newest first, as CSV (dates in UTC ISO 8601, levels joined by `|`). */
export async function exportAdminGamesCsv(db: Database, query: AdminGamesExportQuery): Promise<string> {
  const rows = await db
    .select(gameColumns)
    .from(gameSessions)
    .innerJoin(cabinets, eq(cabinets.id, gameSessions.cabinetId))
    .where(gameFilters(query))
    .orderBy(desc(gameSessions.startedAt))
    .limit(MAX_EXPORT_ROWS);
  return toCsv(
    EXPORT_HEADER,
    rows.map((row) => {
      const game = toGame(row as GameRow);
      return [
        game.id,
        game.startedAt,
        game.endedAt,
        game.durationMs === null ? null : Math.round(game.durationMs / 1000),
        game.cabinet,
        game.playerTag,
        game.tagHidden,
        game.outcome,
        game.finalScore,
        game.gameVersion,
        game.levels.join("|"),
      ];
    }),
  );
}

export async function getAdminGame(db: Database, id: string): Promise<AdminGameDetail | null> {
  const [game] = await db
    .select(gameColumns)
    .from(gameSessions)
    .innerJoin(cabinets, eq(cabinets.id, gameSessions.cabinetId))
    .where(eq(gameSessions.id, id));
  if (!game) return null;

  const runs = await db.select().from(levelRuns).where(eq(levelRuns.sessionId, id)).orderBy(asc(levelRuns.startedAt));
  const runIds = runs.map((run) => run.id);

  const [events, kills, paths, [review]] = await Promise.all([
    runIds.length
      ? db
          .select({
            id: gameEvents.id,
            levelRunId: gameEvents.levelRunId,
            tMs: gameEvents.tMs,
            type: gameEvents.type,
            payload: gameEvents.payload,
          })
          .from(gameEvents)
          .innerJoin(levelRuns, eq(levelRuns.id, gameEvents.levelRunId))
          .where(inArray(gameEvents.levelRunId, runIds))
          .orderBy(asc(levelRuns.startedAt), asc(gameEvents.tMs))
          .limit(MAX_DETAIL_EVENTS + 1)
      : [],
    runIds.length
      ? db
          .select({ levelRunId: gameEvents.levelRunId, n: count() })
          .from(gameEvents)
          .where(and(inArray(gameEvents.levelRunId, runIds), eq(gameEvents.type, "enemy_killed")))
          .groupBy(gameEvents.levelRunId)
      : [],
    // Every n-th sample so a long run stays under MAX_PATH_POINTS.
    runIds.length
      ? db.execute<Row>(sql`
          select level_run_id, x, z from (
            select level_run_id, x, z, t_ms,
              row_number() over (partition by level_run_id order by t_ms) as rn,
              count(*) over (partition by level_run_id) as n
            from position_samples where level_run_id in ${runIds}
          ) s
          where (rn - 1) % greatest(1, ceil(n::numeric / ${MAX_PATH_POINTS})::int) = 0
          order by level_run_id, t_ms
        `)
      : [],
    db
      .select({ id: reviews.id, rating: reviews.rating, body: reviews.body, status: reviews.status })
      .from(reviews)
      .where(eq(reviews.sessionId, id)),
  ]);

  const killsByRun = new Map(kills.map((row) => [row.levelRunId, row.n]));
  const pathByRun = new Map<string, [number, number][]>();
  for (const row of paths) {
    const key = String(row.level_run_id);
    if (!pathByRun.has(key)) pathByRun.set(key, []);
    pathByRun.get(key)!.push([num(row.x), num(row.z)]);
  }

  return {
    ...toGame(game as GameRow),
    runs: runs.map((run) => ({
      id: run.id,
      level: run.level,
      outcome: run.outcome,
      score: run.score,
      durationMs: run.durationMs,
      damageDealt: run.damageDealt,
      damageTaken: run.damageTaken,
      startedAt: run.startedAt.toISOString(),
      endedAt: run.endedAt?.toISOString() ?? null,
      kills: killsByRun.get(run.id) ?? 0,
      path: pathByRun.get(run.id) ?? [],
    })),
    events: events.slice(0, MAX_DETAIL_EVENTS).map((event) => ({ ...event, type: event.type as EventType })),
    eventsTruncated: events.length > MAX_DETAIL_EVENTS,
    review: review ? { ...review, rating: review.rating / POINTS_PER_STAR } : null,
  };
}

/**
 * Deletes a game with its level runs, events and positions (cascade), and its
 * review: signed by the game's tag, it would lose its author.
 */
export async function deleteAdminGame(db: Database, id: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.delete(reviews).where(eq(reviews.sessionId, id));
    const rows = await tx.delete(gameSessions).where(eq(gameSessions.id, id)).returning({ id: gameSessions.id });
    return rows.length > 0;
  });
}
