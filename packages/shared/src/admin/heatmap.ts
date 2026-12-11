import { z } from "zod";
import { levelSchema } from "../game/enums.ts";
import { adminPeriodSchema } from "./traffic.ts";

// `GET /v1/admin/heatmap`: where players go, kill and die on one level, over every game of the period.

/** What is counted per cell: position samples, `enemy_killed` or `player_died` event positions. */
export const HEATMAP_LAYERS = ["presence", "kills", "deaths"] as const;
export const heatmapLayerSchema = z.enum(HEATMAP_LAYERS);
export type HeatmapLayer = z.infer<typeof heatmapLayerSchema>;

/** Cells along the longer side of the level. */
export const HEATMAP_GRID = 64;

export const adminHeatmapQuerySchema = z.object({
  level: levelSchema.default("lobby"),
  layer: heatmapLayerSchema.default("presence"),
  days: adminPeriodSchema,
});
export type AdminHeatmapQuery = z.infer<typeof adminHeatmapQuerySchema>;

export const adminHeatmapSchema = z.object({
  level: levelSchema,
  layer: heatmapLayerSchema,
  days: z.number().int(),
  /** Level runs of the period that sent positions. */
  runs: z.number().int(),
  /** Points counted in `cells` (samples or events). */
  points: z.number().int(),
  /**
   * Top-down area covered (Unity x and z), from the presence samples of the
   * period without the 0.5 % most extreme on each side. `null` without samples.
   */
  bounds: z.object({ minX: z.number(), maxX: z.number(), minZ: z.number(), maxZ: z.number() }).nullable(),
  cellSize: z.number(),
  cols: z.number().int(),
  rows: z.number().int(),
  /** Non-empty cells: `[col, row, count]`, col along x, row along z (0 = min). */
  cells: z.array(z.tuple([z.number().int(), z.number().int(), z.number().int()])),
  maxCount: z.number().int(),
});
export type AdminHeatmap = z.infer<typeof adminHeatmapSchema>;
