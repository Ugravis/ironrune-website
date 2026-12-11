import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { getStatsOverview } from "@/lib/api";

/** Straight red band under the hero. */
export function StatsBandFrame({ children }: { children: ReactNode }) {
  return (
    <section className="bg-primary py-12 text-primary-foreground">
      <div className="mx-auto max-w-6xl px-4">{children}</div>
    </section>
  );
}

export async function StatsBand() {
  const [t, format, stats] = await Promise.all([getTranslations(), getFormatter(), getStatsOverview()]);
  if (!stats) return <p className="text-center">{t("Common.unavailable")}</p>;

  const items = [
    { label: t("Stats.gamesPlayed"), value: format.number(stats.gamesPlayed) },
    {
      label: t("Stats.playTime"),
      value: format.number(stats.playTimeMs / 3_600_000, { style: "unit", unit: "hour", unitDisplay: "short", maximumFractionDigits: 1 }),
    },
    { label: t("Stats.enemiesKilled"), value: format.number(stats.enemiesKilled) },
    { label: t("Stats.bossesDefeated"), value: format.number(stats.bossesDefeated) },
  ];

  return (
    <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="flex flex-col-reverse">
          <dt className="text-sm tracking-[0.2em] text-primary-foreground/80 uppercase">{s.label}</dt>
          <dd className="font-display text-5xl font-bold sm:text-6xl">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function StatsBandSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-20 bg-primary-foreground/20" />
      ))}
    </div>
  );
}
