import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Logo3D } from "@/components/brand/logo-3d";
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
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-6 bg-foreground p-6 text-background">
        <Logo3D alt="" className="w-full max-w-sm" />
        <p className="font-display text-xl tracking-[0.3em] uppercase">{t("comingSoon")}</p>
      </div>
    </main>
  );
}
