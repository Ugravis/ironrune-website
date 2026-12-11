import type { AdminStats } from "@ironrune/shared";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import { getFormatter, getTranslations } from "next-intl/server";
import { durationParts } from "@/lib/duration";

const SEGMENTS = [
  { key: "cleared", className: "bg-chart-2" },
  { key: "died", className: "bg-destructive" },
  { key: "abandoned", className: "bg-muted-foreground/50" },
] as const;

/** Per level: attempts and how they ended, as a stacked bar. */
export async function LevelFunnel({ levels }: { levels: AdminStats["levels"] }) {
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  if (levels.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{t("Admin.overview.noData")}</p>;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("Admin.overview.level")}</TableHead>
          <TableHead className="text-right">{t("Admin.overview.runs")}</TableHead>
          <TableHead className="w-2/5">
            <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-normal">
              {SEGMENTS.map(({ key, className }) => (
                <span key={key} className="inline-flex items-center gap-1.5">
                  <span aria-hidden className={`size-2 rounded-sm ${className}`} />
                  {t(`Admin.overview.${key}`)}
                </span>
              ))}
            </span>
          </TableHead>
          <TableHead className="hidden text-right sm:table-cell">{t("Admin.overview.clearTime")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {levels.map((level) => (
          <TableRow key={level.level}>
            <TableCell className="font-medium">{t(`Levels.${level.level}`)}</TableCell>
            <TableCell className="text-right tabular-nums">{format.number(level.runs)}</TableCell>
            <TableCell>
              <div
                className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label={SEGMENTS.map(({ key }) => `${t(`Admin.overview.${key}`)} ${level[key]}`).join(", ")}
              >
                {SEGMENTS.map(({ key, className }) => (
                  <span key={key} className={className} style={{ width: `${(level[key] / level.runs) * 100}%` }} />
                ))}
              </div>
              <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
                {format.number(level.cleared / level.runs, { style: "percent", maximumFractionDigits: 0 })}{" "}
                {t("Admin.overview.cleared").toLowerCase()}
              </span>
            </TableCell>
            <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">
              {level.avgDurationMs === null ? "—" : t("Admin.duration", durationParts(level.avgDurationMs))}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
