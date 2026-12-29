import type { StatsOverview } from "@ironrune/shared";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getFormatter, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { EnemyViewer } from "@/components/three/enemy-viewer";
import { ALL_FOES } from "@/lib/bestiary";
import { DUNGEONS } from "@/lib/levels";

const KICKER = "font-display text-sm tracking-[0.3em] uppercase";

function Record({ kicker, children, className = "", kickerClass = "text-primary" }: { kicker: ReactNode; children: ReactNode; className?: string; kickerClass?: string }) {
  return (
    <div className={`flex flex-col gap-3 p-6 ${className}`}>
      <p className={`${KICKER} ${kickerClass}`}>{kicker}</p>
      {children}
    </div>
  );
}

/** Best score, deadliest foe (with its model when it has one) and deadliest level. */
export async function StatsRecords({ stats }: { stats: StatsOverview }) {
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const foe = stats.deadliestFoe;
  const foeModel = foe && ALL_FOES.find((entry) => entry.slug === foe.source);
  const level = stats.deadliestLevel;
  const levelIndex = level ? DUNGEONS.indexOf(level.level as (typeof DUNGEONS)[number]) : -1;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[5fr_4fr]">
      <Record kicker={t("Stats.bestScore")} className="justify-between bg-primary text-primary-foreground" kickerClass="text-primary-foreground/80">
        <p className="font-display text-7xl leading-none font-bold tabular-nums sm:text-8xl">
          {stats.bestScore === null ? "—" : format.number(stats.bestScore)}
        </p>
        <p className="text-primary-foreground/80">{t("Stats.bestScoreHint")}</p>
      </Record>

      <div className="grid overflow-hidden bg-stage sm:grid-cols-2 md:row-span-2 md:grid-cols-1 [clip-path:polygon(0_0,100%_0,100%_94%,88%_100%,0_100%)]">
        <Record kicker={t("Stats.deadliestFoe")}>
          <p className="font-display text-5xl leading-none font-bold uppercase">{foe ? t(`Foes.${foe.source}`) : "—"}</p>
          <p className="text-muted-foreground">{foe ? t("Stats.deaths", { count: foe.deaths }) : t("Stats.none")}</p>
        </Record>
        {foeModel ? (
          <EnemyViewer url={foeModel.model} animation={foeModel.idle} targetSize={foeModel.size} yaw={foeModel.yaw} className="aspect-square w-full md:aspect-[4/3]" />
        ) : (
          <div aria-hidden className="grid aspect-[4/3] place-items-center font-display text-9xl font-bold text-foreground/10">?</div>
        )}
      </div>

      <Record kicker={t("Stats.deadliestLevel")} className="border-l-8 border-primary bg-panel">
        {level && levelIndex >= 0 && (
          <p className={`${KICKER} text-muted-foreground`}>
            {levelIndex % 2 ? "S" : "N"} · 0{levelIndex + 1}
          </p>
        )}
        <p className="font-display text-5xl leading-none font-bold uppercase">{level ? t(`Levels.${level.level}`) : "—"}</p>
        <p className="text-muted-foreground">{level ? t("Stats.deaths", { count: level.deaths }) : t("Stats.none")}</p>
      </Record>
    </div>
  );
}

export function StatsRecordsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[5fr_4fr]">
      <Skeleton className="h-52" />
      <Skeleton className="h-52 md:row-span-2 md:h-auto" />
      <Skeleton className="h-44" />
    </div>
  );
}
