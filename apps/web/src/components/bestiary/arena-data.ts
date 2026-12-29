import { getTranslations } from "next-intl/server";
import type { ArenaEnemy, ArenaLabels } from "@/components/three/combat/combat-arena";
import { ALL_FOES, type AnimationId, type BestiaryEntry, FOES_BY_LEVEL, type FoeModel, isBoss, maxHp } from "@/lib/bestiary";
import type { BossEntry } from "@/lib/bosses";

/** Looping clips besides the idle and walk ones. */
const LOOPING = new Set<AnimationId>(["Chase", "Run", "Roll", "Stunned"]);

/** Translated props for a `CombatArena`, from the enemy and boss registries. */
export async function getArenaProps(
  entries: readonly (BestiaryEntry | BossEntry)[] = ALL_FOES,
): Promise<{ enemies: ArenaEnemy[]; labels: ArenaLabels }> {
  const t = await getTranslations();
  const levelName = (slug: string) => {
    const group = FOES_BY_LEVEL.find(({ foes, boss }) => boss?.slug === slug || foes.some((foe) => foe.slug === slug));
    return group ? t(`Levels.${group.level}`) : "";
  };
  return {
    enemies: entries.map((e) => ({
      slug: e.slug,
      name: t(`Foes.${e.slug}`),
      group: levelName(e.slug),
      model: e.model,
      size: e.size,
      yaw: e.yaw,
      boss: isBoss(e),
      walk: e.walk,
      attacks: e.attacks,
      maxHp: maxHp(e),
    })),
    labels: { strike: t("Bestiary.strike"), ko: t("Bestiary.ko"), crit: t("Bestiary.crit"), hp: t("Bestiary.hp"), boss: t("LevelsPage.boss") },
  };
}

/** Every clip of a model, for the arena's animation picker. */
export async function getPicker({ animations, idle, walk }: FoeModel) {
  const t = await getTranslations("Bestiary.anims");
  return animations.map((id) => ({ id, label: t(id), loop: id === idle || id === walk || LOOPING.has(id) }));
}
