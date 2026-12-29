import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BestiaryBrowser, type BrowserFoe } from "@/components/bestiary/bestiary-browser";
import { BestiaryEntry } from "@/components/bestiary/bestiary-entry";
import { BossSection } from "@/components/bestiary/boss-section";
import { PageHeader } from "@/components/layout/page-header";
import { BESTIARY, type FoeModel, FOES_BY_LEVEL, maxHp } from "@/lib/bestiary";
import { DUNGEONS } from "@/lib/levels";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Bestiary");
  return { title: t("title"), description: t("description") };
}

/** Picture made from the GLB by `apps/web/scripts/render-thumbnails.py`. */
const thumbnail = ({ model }: FoeModel) => model.replace("/models/", "/models/thumbs/").replace(".glb", ".webp");

export default async function BestiaryPage() {
  const t = await getTranslations();

  const levels = FOES_BY_LEVEL.map(({ level }) => ({
    id: level,
    name: t(`Levels.${level}`),
    number: t("LevelsPage.number", { number: String(DUNGEONS.indexOf(level) + 1).padStart(2, "0") }),
  }));
  const foes = FOES_BY_LEVEL.flatMap(({ level, foes: enemies, boss }): BrowserFoe[] => [
    ...enemies.flatMap(({ entry }) =>
      entry
        ? {
            slug: entry.slug,
            name: t(`Foes.${entry.slug}`),
            level,
            rank: entry.tier,
            maxHp: maxHp(entry),
            thumbnail: thumbnail(entry),
            entry: <BestiaryEntry entry={entry} index={BESTIARY.indexOf(entry)} />,
          }
        : [],
    ),
    ...(boss
      ? [
          {
            slug: boss.slug,
            name: t(`Foes.${boss.slug}`),
            level,
            rank: "boss" as const,
            maxHp: boss.maxHp,
            thumbnail: thumbnail(boss),
            entry: <BossSection boss={boss} level={level} />,
          },
        ]
      : []),
  ]);

  return (
    <main className="flex w-full flex-col gap-16 py-12">
      <div className="mx-auto w-full max-w-6xl px-4">
        <PageHeader title={t("Bestiary.title")} description={t("Bestiary.description")} />
      </div>
      <BestiaryBrowser foes={foes} levels={levels} />
    </main>
  );
}
