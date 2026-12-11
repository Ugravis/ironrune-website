import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CabinetSection, CabinetSectionSkeleton } from "@/components/cabinet/cabinet-section";
import { StatsBand, StatsBandFrame, StatsBandSkeleton } from "@/components/home/stats-band";
import { PageHeader, SectionTitle, Unavailable } from "@/components/layout/page-header";
import { StatsRecords, StatsRecordsSkeleton } from "@/components/stats/stats-grid";
import { getStatsOverview } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Stats");
  return { title: t("title"), description: t("description") };
}

async function Records() {
  const [t, stats] = await Promise.all([getTranslations("Common"), getStatsOverview()]);
  return stats ? <StatsRecords stats={stats} /> : <Unavailable>{t("unavailable")}</Unavailable>;
}

export default async function StatsPage() {
  const t = await getTranslations("Stats");

  return (
    <main className="flex flex-col gap-16 pb-12">
      <div className="mx-auto w-full max-w-6xl px-4 pt-12">
        <PageHeader title={t("title")} description={t("description")} />
      </div>

      <StatsBandFrame>
        <Suspense fallback={<StatsBandSkeleton />}>
          <StatsBand />
        </Suspense>
      </StatsBandFrame>

      <section className="mx-auto w-full max-w-6xl px-4">
        <SectionTitle>{t("recordsTitle")}</SectionTitle>
        <Suspense fallback={<StatsRecordsSkeleton />}>
          <Records />
        </Suspense>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4">
        <SectionTitle>{t("cabinetTitle")}</SectionTitle>
        <Suspense fallback={<CabinetSectionSkeleton />}>
          <CabinetSection />
        </Suspense>
      </section>
    </main>
  );
}
