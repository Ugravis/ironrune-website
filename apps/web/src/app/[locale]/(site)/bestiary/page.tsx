import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BestiaryEntry } from "@/components/bestiary/bestiary-entry";
import { PageHeader } from "@/components/layout/page-header";
import { BESTIARY } from "@/lib/bestiary";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Bestiary");
  return { title: t("title"), description: t("description") };
}

export default async function BestiaryPage() {
  const t = await getTranslations("Bestiary");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />
      {BESTIARY.map((entry, i) => (
        <BestiaryEntry key={entry.slug} entry={entry} index={i} />
      ))}
    </main>
  );
}
