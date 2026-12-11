import type { AdminLevelRun } from "@ironrune/shared";
import { getTranslations } from "next-intl/server";

const SIZE = 240;
const PAD = 12;

/**
 * Top-down trace of one level run: faint dots pile up where the player stayed
 * (a cheap heatmap), the line shows the route.
 */
export async function PathMap({ run, index }: { run: AdminLevelRun; index: number }) {
  const t = await getTranslations();
  const label = `${index + 1}. ${t(`Levels.${run.level}`)}`;
  const tone = (index % 5) + 1;
  if (run.path.length < 2) {
    return (
      <figure className="flex flex-col gap-2">
        <div className="flex aspect-square items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
          {t("Admin.games.noPath")}
        </div>
        <figcaption className="text-sm font-medium">{label}</figcaption>
      </figure>
    );
  }

  const xs = run.path.map(([x]) => x);
  const zs = run.path.map(([, z]) => z);
  const [minX, maxX, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const span = Math.max(maxX - minX, maxZ - minZ) || 1;
  const scale = (SIZE - 2 * PAD) / span;
  // Centre the shorter axis; z grows "up" on the map.
  const offX = PAD + (SIZE - 2 * PAD - (maxX - minX) * scale) / 2;
  const offZ = PAD + (SIZE - 2 * PAD - (maxZ - minZ) * scale) / 2;
  const project = ([x, z]: [number, number]) => [offX + (x - minX) * scale, SIZE - offZ - (z - minZ) * scale] as const;
  const points = run.path.map(project);
  const color = `var(--chart-${tone})`;
  const [start, end] = [points[0]!, points.at(-1)!];

  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="aspect-square w-full rounded-lg border bg-muted/30" role="img" aria-label={label}>
        {points.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={4} fill={color} opacity={0.06} />
        ))}
        <polyline
          points={points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
          fill="none"
          stroke={color}
          strokeWidth={1.25}
          strokeLinejoin="round"
          opacity={0.9}
        />
        <circle cx={start[0]} cy={start[1]} r={4} fill="var(--foreground)" />
        <rect x={end[0] - 4} y={end[1] - 4} width={8} height={8} fill="var(--foreground)" />
      </svg>
      <figcaption className="text-sm font-medium">{label}</figcaption>
    </figure>
  );
}
