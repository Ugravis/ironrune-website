import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BOSS_ENTRIES } from "@/lib/bosses";
import { type Dungeon, LEVEL_DETAILS, type LevelDetails } from "@/lib/levels";
import { BossThumbnail } from "./boss-thumbnail";
import { FoeThumbnail } from "./foe-thumbnail";
import { LevelArtwork } from "./level-artwork";

const headingClass = "font-display text-sm tracking-[0.2em] uppercase";

/** One level: artwork, story and boss, then the enemies met there. Fight details stay in the bestiary. */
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
          <div className="flex items-center gap-4 self-end border-l-4 border-primary pl-4">
            <BossThumbnail boss={bossEntry} />
            <div className="min-w-0">
              <h3 className={headingClass}>{t("LevelsPage.boss")}</h3>
              <p className="mt-1 font-display text-3xl leading-none font-bold uppercase">{boss ? t(`Foes.${boss}`) : t("LevelsPage.unrevealed")}</p>
              {bossEntry ? (
                <Link href={`/bestiary#${bossEntry.slug}`} className="mt-2 inline-block font-display text-sm tracking-[0.15em] whitespace-nowrap text-primary uppercase transition-transform sm:tracking-[0.3em] hover:translate-x-1">
                  {t("Bestiary.fightBoss")} →
                </Link>
              ) : (
                // No bestiary entry to link to yet: the text is shown here meanwhile.
                <p className="mt-2 text-sm text-muted-foreground">{boss ? t(`LevelsPage.bosses.${boss}`) : t("LevelsPage.bossSoon")}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h3 className={headingClass}>{t("LevelsPage.enemies")}</h3>
          {enemies.length > 0 ? (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {enemies.map((enemy) => (
                <li key={enemy}>
                  <FoeThumbnail enemy={enemy} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="bg-panel p-6 text-muted-foreground">{t("LevelsPage.enemiesSoon")}</p>
          )}
        </div>
      </div>
    </article>
  );
}
