import { cn } from "@ironrune/ui/lib/utils";
import { getTranslations } from "next-intl/server";
import { BossTag } from "@/components/bestiary/boss-tag";
import { EnemyViewer } from "@/components/three/enemy-viewer";
import { Link } from "@/i18n/navigation";
import type { BossEntry } from "@/lib/bosses";

/** Keeps wings and horns inside a card, lower than the bestiary's stage. */
const CARD_SCALE = 0.82;

/** Boss of a level, closing its enemy grid: a red-framed card that fills the end of the last row. */
export async function BossCard({ boss, className }: { boss: BossEntry; className?: string }) {
  const t = await getTranslations();

  return (
    <Link href={`/bestiary#${boss.slug}`} className={cn("group flex h-full flex-col border-4 border-primary bg-panel", className)}>
      <div className="relative min-h-64 flex-1 bg-stage">
        <EnemyViewer url={boss.model} animation={boss.walk} targetSize={(boss.size ?? 2.4) * CARD_SCALE} yaw={boss.yaw} className="h-full min-h-64 w-full" />
        <BossTag className="absolute top-4 left-5">{t("LevelsPage.boss")}</BossTag>
      </div>
      <div className="flex flex-col gap-2 border-t-4 border-primary p-5">
        <h4 className="font-display text-2xl font-bold uppercase transition-colors group-hover:text-primary">{t(`Foes.${boss.slug}`)}</h4>
        <p className="opacity-80">{t(`LevelsPage.bosses.${boss.slug}`)}</p>
        <span className="font-display text-sm tracking-[0.3em] text-primary uppercase transition-transform group-hover:translate-x-1">
          {t("Bestiary.fightBoss")} →
        </span>
      </div>
    </Link>
  );
}
