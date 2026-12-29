import { getTranslations } from "next-intl/server";
import { EnemyViewer } from "@/components/three/enemy-viewer";
import { Link } from "@/i18n/navigation";
import { FOES_BY_LEVEL } from "@/lib/bestiary";
import { BossTag } from "./boss-tag";
import { CardCarousel } from "./card-carousel";

/** Home teaser: a carousel of enemy cards in level order, each with a small turning model. */
export async function BestiaryPreview() {
  const t = await getTranslations();

  return (
    <CardCarousel labels={{ previous: t("Bestiary.previous"), next: t("Bestiary.next") }}>
      {FOES_BY_LEVEL.flatMap(({ level, foes, boss }) => [
        ...foes.map(({ slug, entry }) =>
          entry ? (
            <Link key={slug} href={`/bestiary#${slug}`} className="group flex h-full flex-col bg-panel">
              <div className="bg-stage">
                <EnemyViewer url={entry.model} animation={entry.idle} targetSize={entry.size} yaw={entry.yaw} className="aspect-[4/3] w-full" />
              </div>
              <div className="flex flex-1 flex-col gap-2 border-t-4 border-primary p-5">
                <p className="font-display text-xs tracking-[0.3em] text-muted-foreground uppercase">{t(`Levels.${level}`)}</p>
                <h3 className="font-display text-3xl font-bold uppercase transition-colors group-hover:text-primary">{t(`Foes.${slug}`)}</h3>
                <p className="flex-1 opacity-80">{t(`Bestiary.entries.${entry.slug}.lore`)}</p>
                <span className="font-display text-sm tracking-[0.3em] text-primary uppercase transition-transform group-hover:translate-x-1">{t("Bestiary.details")} →</span>
              </div>
            </Link>
          ) : (
            <div key={slug} aria-disabled className="flex h-full flex-col bg-panel/60">
              <div className="flex aspect-[4/3] items-center justify-center bg-stage">
                <span aria-hidden className="font-display text-8xl font-bold text-foreground/15">?</span>
              </div>
              <div className="flex flex-1 flex-col gap-2 border-t-4 border-border p-5">
                <p className="font-display text-xs tracking-[0.3em] text-muted-foreground uppercase">{t(`Levels.${level}`)}</p>
                <h3 className="font-display text-3xl font-bold text-muted-foreground uppercase">{t(`Foes.${slug}`)}</h3>
                <span className="font-display text-sm tracking-[0.3em] text-muted-foreground uppercase">{t("Bestiary.soon")}</span>
              </div>
            </div>
          ),
        ),
        boss && (
          <Link key={boss.slug} href={`/bestiary#${boss.slug}`} className="group flex h-full flex-col bg-panel border-4 border-primary">
            <div className="relative bg-stage">
              <EnemyViewer url={boss.model} animation={boss.walk} targetSize={boss.size} yaw={boss.yaw} className="aspect-[4/3] w-full" />
              <BossTag className="absolute top-4 left-5">{t("LevelsPage.boss")}</BossTag>
            </div>
            <div className="flex flex-1 flex-col gap-2 border-t-4 border-primary p-5">
              <p className="font-display text-xs tracking-[0.3em] text-muted-foreground uppercase">{t(`Levels.${level}`)}</p>
              <h3 className="font-display text-3xl font-bold uppercase transition-colors group-hover:text-primary">{t(`Foes.${boss.slug}`)}</h3>
              <p className="flex-1 opacity-80">{t(`LevelsPage.bosses.${boss.slug}`)}</p>
              <span className="font-display text-sm tracking-[0.3em] text-primary uppercase transition-transform group-hover:translate-x-1">{t("Bestiary.fightBoss")} →</span>
            </div>
          </Link>
        ),
      ])}
    </CardCarousel>
  );
}
