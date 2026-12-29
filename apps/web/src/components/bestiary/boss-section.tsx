import { getTranslations } from "next-intl/server";
import { CombatArena } from "@/components/three/combat/combat-arena";
import type { BossEntry } from "@/lib/bosses";
import type { Dungeon } from "@/lib/levels";
import { getArenaProps, getPicker } from "./arena-data";
import { BossTag } from "./boss-tag";

/** Boss closing a level of the bestiary: full-width band, same controls as the enemies. */
export async function BossSection({ boss, level }: { boss: BossEntry; level: Dungeon }) {
  const [t, arena, picker] = await Promise.all([getTranslations(), getArenaProps([boss]), getPicker(boss)]);

  return (
    <article id={boss.slug} className="scroll-mt-16 border-y-4 border-primary bg-stage">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[3fr_2fr] lg:gap-12">
        <CombatArena {...arena} mode="revive" picker={picker} pickerLabel={t("Bestiary.animations")} className="h-[32rem] w-full lg:h-[40rem]" />
        <header className="flex flex-col gap-4">
          <BossTag className="ml-1 text-lg">{t("Bestiary.bossOf", { level: t(`Levels.${level}`) })}</BossTag>
          <h3 className="font-display text-6xl leading-none font-bold uppercase sm:text-7xl">{t(`Foes.${boss.slug}`)}</h3>
          <p className="text-lg">{t(`LevelsPage.bosses.${boss.slug}`)}</p>
          <p className="text-sm text-muted-foreground">
            {t("Bestiary.fight")} {t("Bestiary.hint")}
          </p>
        </header>
      </div>
    </article>
  );
}
