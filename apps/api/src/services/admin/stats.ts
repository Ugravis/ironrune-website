import {
  type Ability,
  type AdminStats,
  type DamageSource,
  LEVELS,
  type Level,
  type SessionOutcome,
} from "@ironrune/shared";
import { sql } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { ONLINE_THRESHOLD_S } from "../public/cabinet-status.js";
import { num, periodBounds, type Row } from "./period.js";

export async function getAdminStats(db: Database, days: number, timezone: string): Promise<AdminStats> {
  const { start, previousStart, series, localDay } = periodBounds(days, timezone);
  const current = sql`s.started_at >= ${start}`;
  const previous = sql`s.started_at < ${start}`;
  const duration = sql`extract(epoch from (s.ended_at - s.started_at)) * 1000`;
  const runsInWindow = sql`r.started_at >= ${start}`;

  const [[totals], daily, outcomes, levels, deaths, abilities, cabinets] = await Promise.all([
    db.execute<Row>(sql`
      select
        count(*) filter (where ${current}) as games,
        count(*) filter (where ${previous}) as previous_games,
        count(distinct s.player_tag) filter (where ${current}) as players,
        count(distinct s.player_tag) filter (where ${previous}) as previous_players,
        avg(${duration}) filter (where ${current} and s.ended_at is not null) as avg_duration,
        avg(${duration}) filter (where ${previous} and s.ended_at is not null) as previous_avg_duration,
        count(*) filter (where ${current} and s.outcome = 'completed') as completed,
        count(*) filter (where ${current} and s.ended_at is not null) as ended,
        count(*) filter (where ${previous} and s.outcome = 'completed') as previous_completed,
        count(*) filter (where ${previous} and s.ended_at is not null) as previous_ended,
        max(s.final_score) filter (where ${current}) as best_score,
        (select coalesce(sum(r.duration_ms), 0) from level_runs r where ${runsInWindow}) as play_time
      from game_sessions s where s.started_at >= ${previousStart}
    `),
    db.execute<Row>(sql`
      with days as (${series})
      select to_char(d.day, 'YYYY-MM-DD') as day, count(s.id) as games,
        count(s.id) filter (where s.outcome = 'completed') as completed
      from days d left join game_sessions s on ${localDay(sql`s.started_at`)} = d.day
      group by d.day order by d.day
    `),
    db.execute<Row>(sql`
      select s.outcome, count(*) as games from game_sessions s where ${current} group by 1 order by 2 desc
    `),
    db.execute<Row>(sql`
      select r.level, count(*) as runs,
        count(*) filter (where r.outcome = 'cleared') as cleared,
        count(*) filter (where r.outcome = 'died') as died,
        count(*) filter (where r.outcome = 'abandoned') as abandoned,
        avg(r.duration_ms) filter (where r.outcome = 'cleared') as avg_duration
      from level_runs r where ${runsInWindow} group by 1
    `),
    db.execute<Row>(sql`
      select e.payload->>'killer' as source, count(*) as deaths
      from game_events e join level_runs r on r.id = e.level_run_id
      where e.type = 'player_died' and ${runsInWindow}
      group by 1 order by 2 desc, 1 limit 8
    `),
    db.execute<Row>(sql`
      select e.payload->>'ability' as ability, count(*) as uses
      from game_events e join level_runs r on r.id = e.level_run_id
      where e.type = 'ability_used' and ${runsInWindow}
      group by 1 order by 2 desc, 1
    `),
    db.execute<Row>(sql`
      select id, name, status, last_seen_at,
        coalesce(last_seen_at > now() - make_interval(secs => ${ONLINE_THRESHOLD_S}), false) as online
      from cabinets order by name
    `),
  ]);

  const rate = (done: unknown, ended: unknown) => (num(ended) === 0 ? 0 : num(done) / num(ended));
  const byLevel = new Map(levels.map((row) => [row.level as Level, row]));

  return {
    days,
    totals: {
      games: { current: num(totals?.games), previous: num(totals?.previous_games) },
      players: { current: num(totals?.players), previous: num(totals?.previous_players) },
      avgDurationMs: { current: num(totals?.avg_duration), previous: num(totals?.previous_avg_duration) },
      completionRate: {
        current: rate(totals?.completed, totals?.ended),
        previous: rate(totals?.previous_completed, totals?.previous_ended),
      },
      playTimeMs: num(totals?.play_time),
      bestScore: totals?.best_score == null ? null : num(totals.best_score),
    },
    daily: daily.map((r) => ({ day: String(r.day), games: num(r.games), completed: num(r.completed) })),
    outcomes: outcomes.map((r) => ({ outcome: (r.outcome ?? null) as SessionOutcome | null, games: num(r.games) })),
    levels: LEVELS.filter((level) => byLevel.has(level)).map((level) => {
      const row = byLevel.get(level)!;
      return {
        level,
        runs: num(row.runs),
        cleared: num(row.cleared),
        died: num(row.died),
        abandoned: num(row.abandoned),
        avgDurationMs: row.avg_duration == null ? null : num(row.avg_duration),
      };
    }),
    deaths: deaths.map((r) => ({ source: r.source as DamageSource, deaths: num(r.deaths) })),
    abilities: abilities.map((r) => ({ ability: r.ability as Ability, uses: num(r.uses) })),
    cabinets: cabinets.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      online: r.online === true,
      status: r.status === "playing" ? "playing" : "idle",
      lastSeenAt: r.last_seen_at ? new Date(r.last_seen_at as string | Date).toISOString() : null,
    })),
  };
}
