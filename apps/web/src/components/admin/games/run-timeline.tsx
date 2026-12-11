import type { AdminLevelRun } from "@ironrune/shared";
import { cn } from "@ironrune/ui/lib/utils";
import { getFormatter, getTranslations } from "next-intl/server";
import { durationParts } from "@/lib/duration";

const OUTCOME_STYLE = {
  cleared: "bg-chart-2/80",
  died: "bg-destructive/80",
  abandoned: "bg-muted-foreground/50",
  running: "bg-chart-3/70 animate-pulse",
} as const;

/** One segment per level run, width proportional to its length, then the per-run figures. */
export async function RunTimeline({ runs }: { runs: AdminLevelRun[] }) {
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  if (runs.length === 0) return <p className="text-sm text-muted-foreground">{t("Admin.games.noRuns")}</p>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-9 w-full gap-1 overflow-hidden rounded-lg" aria-hidden>
        {runs.map((run) => (
          <div
            key={run.id}
            className={cn("flex min-w-8 items-center justify-center truncate px-2 text-xs font-medium text-background", OUTCOME_STYLE[run.outcome ?? "running"])}
            style={{ flexGrow: run.durationMs ?? 60_000, flexBasis: 0 }}
            title={t(`Levels.${run.level}`)}
          >
            <span className="truncate">{t(`Levels.${run.level}`)}</span>
          </div>
        ))}
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {runs.map((run, index) => (
          <li key={run.id} className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
            <span className="flex items-center justify-between gap-2 font-medium">
              <span>
                {index + 1}. {t(`Levels.${run.level}`)}
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                {run.outcome ? t(`LevelOutcomes.${run.outcome}`) : t("Admin.games.inProgressBadge")}
              </span>
            </span>
            <span className="text-muted-foreground tabular-nums">
              {run.durationMs === null ? "—" : t("Admin.duration", durationParts(run.durationMs))}
              {run.score !== null && ` · ${t("Admin.games.runScore", { score: format.number(run.score) })}`}
            </span>
            <span className="text-muted-foreground">
              {t("Admin.games.kills", { count: run.kills })}
              {run.damageDealt !== null &&
                ` · ${t("Admin.games.damage", {
                  dealt: format.number(run.damageDealt),
                  taken: format.number(run.damageTaken ?? 0),
                })}`}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
