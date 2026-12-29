import { cn } from "@ironrune/ui/lib/utils";
import { getTranslations } from "next-intl/server";
import { BOSS_ENTRIES } from "@/lib/bosses";
import { type Dungeon, LEVEL_DETAILS, type LevelDetails } from "@/lib/levels";
import { BossCard } from "./boss-card";
import { FoeCard } from "./foe-card";
import { LevelArtwork } from "./level-artwork";

/** Columns left for the boss on the last row of three, by number of enemies already on it. */
const LAST_ROW_SPAN = ["lg:col-span-3", "lg:col-span-2", "lg:col-span-1"];

const headingClass = "font-display text-sm tracking-[0.2em] uppercase";

/** One level: artwork, story, then the enemies met there, closed by the boss. */
export async function LevelSection({ level, index }: { level: Dungeon; index: number }) {
  const t = await getTranslations();
  const { enemies, boss }: LevelDetails = LEVEL_DETAILS[level];
  const bossEntry = BOSS_ENTRIES.find((entry) => entry.slug === boss);
  const number = String(index + 1).padStart(2, "0");

  return (
    <article id={level} className="flex scroll-mt-24 flex-col gap-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4">
        <LevelArtwork level={level} number={number} />

        <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:gap-16">
          <div className="flex flex-col gap-4">
            <p className="font-display text-sm tracking-[0.3em] text-primary uppercase">
              {t("LevelsPage.number", { number })} · {t(`LevelsPage.levels.${level}.difficulty`)}
            </p>
            <h2 className="font-display text-5xl leading-none font-bold uppercase sm:text-6xl">{t(`Levels.${level}`)}</h2>
            <p className="text-lg">{t(`LevelsPage.levels.${level}.description`)}</p>
          </div>
          <div className="self-end border-l-4 border-primary pl-4">
            <h3 className={headingClass}>{t("LevelsPage.boss")}</h3>
            <p className="mt-1 font-display text-3xl font-bold uppercase">{boss ? t(`Foes.${boss}`) : t("LevelsPage.unrevealed")}</p>
            <p className="mt-1 text-muted-foreground">{boss ? t(`LevelsPage.bosses.${boss}`) : t("LevelsPage.bossSoon")}</p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h3 className={headingClass}>{t("LevelsPage.enemies")}</h3>
          {enemies.length > 0 ? (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {enemies.map((enemy) => (
                <li key={enemy}>
                  <FoeCard enemy={enemy} />
                </li>
              ))}
              {bossEntry && (
                <li className={cn(enemies.length % 2 === 0 && "sm:col-span-2", LAST_ROW_SPAN[enemies.length % 3])}>
                  <BossCard boss={bossEntry} />
                </li>
              )}
            </ul>
          ) : (
            <p className="bg-panel p-6 text-muted-foreground">{t("LevelsPage.enemiesSoon")}</p>
          )}
        </div>
      </div>
    </article>
  );
}
