import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CabinetSection, CabinetSectionSkeleton } from "@/components/cabinet/cabinet-section";
import { PageHeader, Unavailable } from "@/components/layout/page-header";
import { StatsGrid, StatsGridSkeleton } from "@/components/stats/stats-grid";
import { getStatsOverview } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Stats");
  return { title: t("title"), description: t("description") };
}

async function Overview() {
  const [t, stats] = await Promise.all([getTranslations("Common"), getStatsOverview()]);
  return stats ? <StatsGrid stats={stats} full /> : <Unavailable>{t("unavailable")}</Unavailable>;
}

export default async function StatsPage() {
  const t = await getTranslations("Stats");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />
      <Suspense fallback={<StatsGridSkeleton cards={7} />}>
        <Overview />
      </Suspense>
      <Suspense fallback={<CabinetSectionSkeleton />}>
        <CabinetSection />
      </Suspense>
    </main>
  );
}
