import type { AdminHeatmap } from "@ironrune/shared";
import { getFormatter, getTranslations } from "next-intl/server";

/** Fill opacity of each step, over the muted surface: one hue, light to dark. */
const STEPS = [0.16, 0.34, 0.52, 0.72, 1];

/**
 * Step of a count. Densities are very skewed (spawn points, corridors), so the
 * scale is logarithmic: the quiet areas stay visible next to the hot spots.
 */
export function stepOf(count: number, max: number) {
  if (max <= 1) return STEPS.length - 1;
  const ratio = Math.log(count) / Math.log(max);
  return Math.min(STEPS.length - 1, Math.floor(ratio * STEPS.length));
}

/** Legend: each step some count reaches, with its smallest count. */
function legendSteps(max: number) {
  return STEPS.flatMap((opacity, i) => {
    const floor = i === 0 ? 1 : Math.ceil(max ** (i / STEPS.length));
    return stepOf(floor, max) === i ? [{ opacity, floor }] : [];
  });
}

/** Top-down heatmap: x to the right, z up, one square per cell. */
export async function HeatmapGrid({ map, label }: { map: AdminHeatmap; label: string }) {
  const [t, format] = await Promise.all([getTranslations("Admin.heatmaps"), getFormatter()]);
  const { cols, rows, cells, maxCount } = map;
  const legend = legendSteps(maxCount);

  return (
    <figure className="flex flex-col gap-3">
      <div className="rounded-lg border bg-muted/40 p-2">
        <svg
          viewBox={`0 0 ${cols} ${rows}`}
          className="mx-auto block max-h-[70vh] w-full"
          style={{ aspectRatio: `${cols} / ${rows}` }}
          role="img"
          aria-label={label}
          shapeRendering="crispEdges"
        >
          {cells.map(([col, row, count]) => (
            <rect
              key={`${col}:${row}`}
              x={col}
              y={rows - 1 - row}
              width={1}
              height={1}
              fill="var(--chart-1)"
              fillOpacity={STEPS[stepOf(count, maxCount)]}
            >
              <title>{t("cellTitle", { count })}</title>
            </rect>
          ))}
        </svg>
      </div>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span>{t("legend")}</span>
        <span className="flex items-center gap-1">
          {legend.map(({ opacity, floor }) => (
            <span key={floor} className="flex items-center gap-1">
              <span
                className="size-3 rounded-[2px] bg-chart-1"
                style={{ opacity }}
                aria-hidden
              />
              <span className="tabular-nums">{format.number(floor)}+</span>
            </span>
          ))}
        </span>
        <span>{t("orientation")}</span>
      </figcaption>
    </figure>
  );
}
