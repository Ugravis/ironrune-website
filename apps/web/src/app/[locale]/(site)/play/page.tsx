import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/page-header";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Play");
  return { title: t("title"), description: t("description") };
}

export default async function PlayPage() {
  const t = await getTranslations("Play");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />
      {/* TODO: embed the Unity WebGL build here. */}
      <div className="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed text-muted-foreground">
        {t("comingSoon")}
      </div>
    </main>
  );
}
