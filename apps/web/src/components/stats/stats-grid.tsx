import type { StatsOverview } from "@ironrune/shared";
import { Card, CardContent, CardHeader, CardDescription } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

function StatCard({ label, value, hint }: { label: ReactNode; value: ReactNode; hint?: ReactNode }) {
  return (
    <Card className="gap-2">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

/** `full` adds the deadliest foe / level cards. */
export async function StatsGrid({ stats, full = false }: { stats: StatsOverview; full?: boolean }) {
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const hours = stats.playTimeMs / 3_600_000;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard label={t("Stats.gamesPlayed")} value={format.number(stats.gamesPlayed)} />
      <StatCard
        label={t("Stats.playTime")}
        value={format.number(hours, { style: "unit", unit: "hour", unitDisplay: "short", maximumFractionDigits: 1 })}
      />
      <StatCard label={t("Stats.enemiesKilled")} value={format.number(stats.enemiesKilled)} />
      <StatCard label={t("Stats.bossesDefeated")} value={format.number(stats.bossesDefeated)} />
      {full && (
        <>
          <StatCard label={t("Stats.bestScore")} value={stats.bestScore === null ? "—" : format.number(stats.bestScore)} />
          <StatCard
            label={t("Stats.deadliestFoe")}
            value={stats.deadliestFoe ? t(`Foes.${stats.deadliestFoe.source}`) : "—"}
            hint={stats.deadliestFoe ? t("Stats.deaths", { count: stats.deadliestFoe.deaths }) : t("Stats.none")}
          />
          <StatCard
            label={t("Stats.deadliestLevel")}
            value={stats.deadliestLevel ? t(`Levels.${stats.deadliestLevel.level}`) : "—"}
            hint={stats.deadliestLevel ? t("Stats.deaths", { count: stats.deadliestLevel.deaths }) : t("Stats.none")}
          />
        </>
      )}
    </div>
  );
}

export function StatsGridSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: cards }, (_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
  );
}
