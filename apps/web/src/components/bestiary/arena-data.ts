import { getTranslations } from "next-intl/server";
import type { ArenaEnemy, ArenaLabels } from "@/components/three/combat/combat-arena";
import { BESTIARY, type BestiaryEntry, FOES_BY_LEVEL, maxHp } from "@/lib/bestiary";

/** Translated props for a `CombatArena`, from the bestiary registry. */
export async function getArenaProps(entries: readonly BestiaryEntry[] = BESTIARY): Promise<{ enemies: ArenaEnemy[]; labels: ArenaLabels }> {
  const t = await getTranslations();
  const levelName = (slug: BestiaryEntry["slug"]) => {
    const group = FOES_BY_LEVEL.find(({ foes }) => foes.some((foe) => foe.slug === slug));
    return group ? t(`Levels.${group.level}`) : "";
  };
  return {
    enemies: entries.map((e) => ({
      slug: e.slug,
      name: t(`Foes.${e.slug}`),
      group: levelName(e.slug),
      model: e.model,
      walk: e.walk,
      attacks: e.attacks,
      maxHp: maxHp(e),
    })),
    labels: { strike: t("Bestiary.strike"), ko: t("Bestiary.ko"), crit: t("Bestiary.crit"), hp: t("Bestiary.hp") },
  };
}
