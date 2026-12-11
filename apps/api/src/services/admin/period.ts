import { sql, type SQL } from "drizzle-orm";

/**
 * Report window of `days` local calendar days ending today (venue timezone),
 * and the window just before it, for deltas.
 */
export function periodBounds(days: number, timezone: string) {
  const today = sql`date_trunc('day', now() at time zone ${timezone})`;
  const start: SQL = sql`((${today} - make_interval(days => ${days - 1})) at time zone ${timezone})`;
  const previousStart: SQL = sql`((${today} - make_interval(days => ${2 * days - 1})) at time zone ${timezone})`;
  /** Local days of the window, oldest first, as a `day` column (date). */
  const series: SQL = sql`select generate_series(${today} - make_interval(days => ${days - 1}), ${today}, interval '1 day')::date as day`;
  const localDay = (column: SQL) => sql`(${column} at time zone ${timezone})::date`;
  return { start, previousStart, series, localDay };
}

export const num = (value: unknown) => Number(value ?? 0);
export type Row = Record<string, unknown>;
