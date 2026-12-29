import type { Metadata } from "next";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { BestiaryBrowser, type BrowserFoe } from "@/components/bestiary/bestiary-browser";
import { BestiaryEntry } from "@/components/bestiary/bestiary-entry";
import { BossSection } from "@/components/bestiary/boss-section";
import { PageHeader } from "@/components/layout/page-header";
import { getBossHp } from "@/lib/api";
import { BESTIARY, enemyHp, FOES_BY_LEVEL, thumbnail } from "@/lib/bestiary";
import { DUNGEONS } from "@/lib/levels";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Bestiary");
  return { title: t("title"), description: t("description") };
}

/** Boss HP come from the admin at request time. */
async function Foes() {
  const [t, bossHp] = await Promise.all([getTranslations(), getBossHp()]);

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
            maxHp: enemyHp(entry),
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
            maxHp: bossHp[boss.slug],
            thumbnail: thumbnail(boss),
            entry: <BossSection boss={boss} level={level} />,
          },
        ]
      : []),
  ]);

  return <BestiaryBrowser foes={foes} levels={levels} />;
}

function FoesSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4">
      <Skeleton className="h-24" />
      <Skeleton className="h-[32rem]" />
    </div>
  );
}

export default async function BestiaryPage() {
  const t = await getTranslations("Bestiary");

  return (
    <main className="flex w-full flex-col gap-16 py-12">
      <div className="mx-auto w-full max-w-6xl px-4">
        <PageHeader title={t("title")} description={t("description")} />
      </div>
      <Suspense fallback={<FoesSkeleton />}>
        <Foes />
      </Suspense>
    </main>
  );
}
