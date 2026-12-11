import { type AdminHeatmap, type AdminHeatmapQuery, HEATMAP_GRID } from "@ironrune/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { num, periodBounds, type Row } from "./period.js";

/** Share of samples dropped on each side of each axis (teleports, falls out of the map). */
const TRIM = 0.005;

/** Points of a layer as a `(x, z)` relation, restricted to the given runs. */
function layerPoints(layer: AdminHeatmapQuery["layer"], runs: SQL) {
  if (layer === "presence") {
    return sql`select p.x, p.z from position_samples p where p.level_run_id in (${runs})`;
  }
  const type = layer === "kills" ? "enemy_killed" : "player_died";
  return sql`
    select (e.payload->'position'->>'x')::real as x, (e.payload->'position'->>'z')::real as z
    from game_events e
    where e.level_run_id in (${runs}) and e.type = ${type} and e.payload ? 'position'`;
}

/**
 * Aggregated top-down heatmap of one level: every game of the period, binned
 * on a grid whose area comes from the presence samples (same grid for every layer).
 */
export async function getHeatmap(db: Database, query: AdminHeatmapQuery, timezone: string): Promise<AdminHeatmap> {
  const { start } = periodBounds(query.days, timezone);
  const runs = sql`select id from level_runs where level = ${query.level} and started_at >= ${start}`;

  const [area] = await db.execute<Row>(sql`
    select
      count(distinct level_run_id) as runs,
      percentile_cont(${TRIM}) within group (order by x) as min_x,
      percentile_cont(${1 - TRIM}) within group (order by x) as max_x,
      percentile_cont(${TRIM}) within group (order by z) as min_z,
      percentile_cont(${1 - TRIM}) within group (order by z) as max_z
    from position_samples where level_run_id in (${runs})
  `);
  const empty = { level: query.level, layer: query.layer, days: query.days, runs: num(area?.runs) };
  if (!area || area.min_x == null) {
    return { ...empty, points: 0, bounds: null, cellSize: 0, cols: 0, rows: 0, cells: [], maxCount: 0 };
  }

  const bounds = { minX: num(area.min_x), maxX: num(area.max_x), minZ: num(area.min_z), maxZ: num(area.max_z) };
  // A level seen as a single point still gets a 1×1 grid.
  const cellSize = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ, 1e-3) / HEATMAP_GRID;
  const cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / cellSize));
  const rows = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) / cellSize));

  // Trimmed samples are dropped; events (rare, all worth showing) go to the nearest edge cell.
  const inArea =
    query.layer === "presence"
      ? sql`where x between ${bounds.minX} and ${bounds.maxX} and z between ${bounds.minZ} and ${bounds.maxZ}`
      : sql`where x is not null and z is not null`;
  const binned = await db.execute<Row>(sql`
    select
      greatest(0, least(floor((x - ${bounds.minX}) / ${cellSize})::int, ${cols - 1})) as col,
      greatest(0, least(floor((z - ${bounds.minZ}) / ${cellSize})::int, ${rows - 1})) as row,
      count(*) as n
    from (${layerPoints(query.layer, runs)}) pts
    ${inArea}
    group by 1, 2
  `);
  const cells = binned.map((r) => [num(r.col), num(r.row), num(r.n)] as [number, number, number]);

  return {
    ...empty,
    points: cells.reduce((sum, [, , n]) => sum + n, 0),
    bounds,
    cellSize,
    cols,
    rows,
    cells,
    maxCount: cells.reduce((max, [, , n]) => Math.max(max, n), 0),
  };
}
