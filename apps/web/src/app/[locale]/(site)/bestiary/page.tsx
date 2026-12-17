import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BestiaryEntry } from "@/components/bestiary/bestiary-entry";
import { PageHeader, SectionTitle } from "@/components/layout/page-header";
import { BESTIARY, FOES_BY_LEVEL } from "@/lib/bestiary";
import { DUNGEONS } from "@/lib/levels";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Bestiary");
  return { title: t("title"), description: t("description") };
}

export default async function BestiaryPage() {
  const t = await getTranslations();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-4 py-12">
      <PageHeader title={t("Bestiary.title")} description={t("Bestiary.description")} />
      {FOES_BY_LEVEL.map(({ level, foes }) => (
        <section key={level} id={level} className="scroll-mt-24">
          <p className="mb-2 font-display text-sm tracking-[0.3em] text-primary uppercase">
            {t("LevelsPage.number", { number: String(DUNGEONS.indexOf(level) + 1).padStart(2, "0") })}
          </p>
          <SectionTitle>{t(`Levels.${level}`)}</SectionTitle>
          <div className="flex flex-col gap-20">
            {foes.map(({ entry }) => entry && <BestiaryEntry key={entry.slug} entry={entry} index={BESTIARY.indexOf(entry)} />)}
          </div>
        </section>
      ))}
    </main>
  );
}
