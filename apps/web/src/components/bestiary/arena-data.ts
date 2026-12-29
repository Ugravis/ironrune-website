import { getTranslations } from "next-intl/server";
import type { ArenaEnemy, ArenaLabels } from "@/components/three/combat/combat-arena";
import { ALL_FOES, type AnimationId, type BestiaryEntry, enemyHp, FOES_BY_LEVEL, type FoeModel, isBoss } from "@/lib/bestiary";
import { getBossHp } from "@/lib/api";
import type { BossEntry } from "@/lib/bosses";

/** Looping clips besides the idle and walk ones. */
const LOOPING = new Set<AnimationId>(["Chase", "Run", "Roll", "Stunned"]);

/** Translated props for a `CombatArena`, from the enemy and boss registries. */
export async function getArenaProps(
  entries: readonly (BestiaryEntry | BossEntry)[] = ALL_FOES,
): Promise<{ enemies: ArenaEnemy[]; labels: ArenaLabels }> {
  const t = await getTranslations();
  // Only bosses need the API: an arena of enemies stays static.
  const bossHp = entries.some(isBoss) ? await getBossHp() : null;
  const fight = (e: BestiaryEntry | BossEntry) => {
    if (!isBoss(e)) return { maxHp: enemyHp(e), damageScale: 1 };
    const maxHp = bossHp?.[e.slug] ?? e.fightLength;
    return { maxHp, damageScale: maxHp / e.fightLength };
  };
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
      ...fight(e),
    })),
    labels: { strike: t("Bestiary.strike"), ko: t("Bestiary.ko"), crit: t("Bestiary.crit"), hp: t("Bestiary.hp"), boss: t("LevelsPage.boss") },
  };
}

/** Every clip of a model, for the arena's animation picker. */
export async function getPicker({ animations, idle, walk }: FoeModel) {
  const t = await getTranslations("Bestiary.anims");
  return animations.map((id) => ({ id, label: t(id), loop: id === idle || id === walk || LOOPING.has(id) }));
}
