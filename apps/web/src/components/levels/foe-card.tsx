import type { Enemy } from "@ironrune/shared";
import { getTranslations } from "next-intl/server";
import { EnemyViewer } from "@/components/three/enemy-viewer";
import { Link } from "@/i18n/navigation";
import { BESTIARY } from "@/lib/bestiary";

/** Enemy of a level: links to its bestiary entry once it has a 3D model. */
export async function FoeCard({ enemy }: { enemy: Enemy }) {
  const t = await getTranslations();
  const entry = BESTIARY.find((e) => e.slug === enemy);

  if (entry) {
    return (
      <Link href={`/bestiary#${entry.slug}`} className="group flex h-full flex-col bg-panel">
        <div className="bg-stage">
          <EnemyViewer url={entry.model} animation={entry.idle} targetSize={entry.size} yaw={entry.yaw} className="aspect-[4/3] w-full" />
        </div>
        <div className="flex flex-1 flex-col gap-2 border-t-4 border-primary p-5">
          <h4 className="font-display text-2xl font-bold uppercase transition-colors group-hover:text-primary">{t(`Foes.${enemy}`)}</h4>
          <p className="flex-1 opacity-80">{t(`LevelsPage.foes.${enemy}`)}</p>
          <span className="font-display text-sm tracking-[0.3em] text-primary uppercase transition-transform group-hover:translate-x-1">
            {t("Bestiary.details")} →
          </span>
        </div>
      </Link>
    );
  }

  return (
    <div className="flex h-full flex-col bg-panel">
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-stage">
        <span aria-hidden className="font-display text-8xl leading-none font-bold text-foreground/15">?</span>
        <span className="font-display text-xs tracking-[0.3em] text-muted-foreground uppercase">{t("LevelsPage.modelSoon")}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 border-t-4 border-border p-5">
        <h4 className="font-display text-2xl font-bold uppercase">{t(`Foes.${enemy}`)}</h4>
        <p className="opacity-80">{t(`LevelsPage.foes.${enemy}`)}</p>
      </div>
    </div>
  );
}
