import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";
import { LevelSection } from "@/components/levels/level-section";
import { DUNGEONS } from "@/lib/levels";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("LevelsPage");
  return { title: t("title"), description: t("description") };
}

export default async function LevelsPage() {
  const t = await getTranslations("LevelsPage");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />
      {DUNGEONS.map((level, i) => (
        <LevelSection key={level} level={level} index={i} />
      ))}
    </main>
  );
}
