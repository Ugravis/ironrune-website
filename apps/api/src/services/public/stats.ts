import { BOSSES, type DamageSource, type Level, type StatsOverview } from "@ironrune/shared";
import { sql } from "drizzle-orm";
import type { Database } from "../../db/client.js";

type Row = Record<string, unknown>;
const num = (value: unknown) => Number(value ?? 0);

export async function getStatsOverview(db: Database): Promise<StatsOverview> {
  const bosses = sql.join(BOSSES.map((b) => sql`${b}`), sql`, `);
  const [totals] = await db.execute<Row>(sql`
    select
      (select count(*) from game_sessions) as games_played,
      (select max(final_score) from game_sessions where player_tag is not null and not tag_hidden) as best_score,
      (select coalesce(sum(duration_ms), 0) from level_runs) as play_time_ms,
      (select count(*) from game_events where type = 'enemy_killed') as enemies_killed,
      (select count(*) from game_events where type = 'enemy_killed' and payload->>'enemy' in (${bosses})) as bosses_defeated
  `);
  const [foe] = await db.execute<Row>(sql`
    select payload->>'killer' as source, count(*) as deaths
    from game_events where type = 'player_died'
    group by 1 order by 2 desc, 1 limit 1
  `);
  const [level] = await db.execute<Row>(sql`
    select level, count(*) as deaths
    from level_runs where outcome = 'died'
    group by 1 order by 2 desc, 1 limit 1
  `);

  return {
    gamesPlayed: num(totals?.games_played),
    playTimeMs: num(totals?.play_time_ms),
    enemiesKilled: num(totals?.enemies_killed),
    bossesDefeated: num(totals?.bosses_defeated),
    bestScore: totals?.best_score == null ? null : num(totals.best_score),
    deadliestFoe: foe ? { source: foe.source as DamageSource, deaths: num(foe.deaths) } : null,
    deadliestLevel: level ? { level: level.level as Level, deaths: num(level.deaths) } : null,
  };
}
