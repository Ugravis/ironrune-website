import type { CabinetStatusResponse } from "@ironrune/shared";
import { sql } from "drizzle-orm";
import type { Database } from "../../db/client.js";

/** A cabinet without heartbeat (or game request) for this long is offline. */
export const ONLINE_THRESHOLD_S = 90;
export const ATTENDANCE_DAYS = 30;

type Row = Record<string, unknown>;

/** Aggregated over all cabinets: online if any is, playing if an online one is. */
export async function getCabinetStatus(db: Database, timezone: string): Promise<CabinetStatusResponse> {
  const [status] = await db.execute<Row>(sql`
    select
      max(last_seen_at) as last_seen_at,
      bool_or(last_seen_at > now() - make_interval(secs => ${ONLINE_THRESHOLD_S})) as online,
      bool_or(last_seen_at > now() - make_interval(secs => ${ONLINE_THRESHOLD_S}) and status = 'playing') as playing
    from cabinets
  `);
  const hours = await db.execute<Row>(sql`
    select extract(hour from started_at at time zone ${timezone})::int as hour, count(*) as games
    from game_sessions
    where started_at > now() - make_interval(days => ${ATTENDANCE_DAYS})
    group by 1
  `);
  const games = new Map(hours.map((row) => [Number(row.hour), Number(row.games)]));
  const lastSeenAt = status?.last_seen_at ? new Date(status.last_seen_at as string | Date) : null;

  return {
    online: status?.online === true,
    playing: status?.playing === true,
    lastSeenAt: lastSeenAt?.toISOString() ?? null,
    attendance: {
      days: ATTENDANCE_DAYS,
      timezone,
      byHour: Array.from({ length: 24 }, (_, hour) => ({ hour, games: games.get(hour) ?? 0 })),
    },
  };
}
