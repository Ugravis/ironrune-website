import { Button } from "@ironrune/ui/components/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { getTranslations } from "next-intl/server";
import { type ReactNode, Suspense } from "react";
import { CabinetSection, CabinetSectionSkeleton } from "@/components/cabinet/cabinet-section";
import { Unavailable } from "@/components/layout/page-header";
import { LeaderboardTable, LeaderboardTableSkeleton } from "@/components/leaderboard/leaderboard-table";
import { StatsGrid, StatsGridSkeleton } from "@/components/stats/stats-grid";
import { Link } from "@/i18n/navigation";
import { ReviewList, ReviewListSkeleton } from "@/components/reviews/review-list";
import { getLeaderboard, getReviews, getStatsOverview } from "@/lib/api";
import { DUNGEONS } from "@/lib/levels";

async function Section({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  const t = await getTranslations("Common");
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {href && (
          <Link href={href} className="text-sm text-muted-foreground hover:text-foreground">
            {t("seeAll")}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

async function TopPlayers() {
  const [t, board] = await Promise.all([getTranslations("Common"), getLeaderboard({ limit: 5 })]);
  return board ? <LeaderboardTable entries={board.entries} /> : <Unavailable>{t("unavailable")}</Unavailable>;
}

async function KeyStats() {
  const [t, stats] = await Promise.all([getTranslations("Common"), getStatsOverview()]);
  return stats ? <StatsGrid stats={stats} /> : <Unavailable>{t("unavailable")}</Unavailable>;
}

async function LatestReviews() {
  const [t, reviews] = await Promise.all([getTranslations("Common"), getReviews(4)]);
  return reviews ? <ReviewList reviews={reviews.items} /> : <Unavailable>{t("unavailable")}</Unavailable>;
}

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-4 py-12 sm:py-20">
      <section className="flex flex-col items-center gap-6 text-center">
        <h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">{t("Metadata.title")}</h1>
        <p className="max-w-md text-lg text-muted-foreground">{t("Home.tagline")}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/leaderboard">{t("Home.cta")}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/stats">{t("Home.ctaSecondary")}</Link>
          </Button>
        </div>
      </section>

      <Suspense fallback={<CabinetSectionSkeleton />}>
        <CabinetSection />
      </Suspense>

      <Section title={t("Home.topTitle")} href="/leaderboard">
        <Suspense fallback={<LeaderboardTableSkeleton />}>
          <TopPlayers />
        </Suspense>
      </Section>

      <Section title={t("Home.statsTitle")} href="/stats">
        <Suspense fallback={<StatsGridSkeleton />}>
          <KeyStats />
        </Suspense>
      </Section>

      <Section title={t("Home.reviewsTitle")} href="/reviews">
        <Suspense fallback={<ReviewListSkeleton />}>
          <LatestReviews />
        </Suspense>
      </Section>

      <Section title={t("Home.pitchTitle")}>
        <p className="max-w-3xl text-muted-foreground">{t("Home.pitch")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {DUNGEONS.map((level) => (
            <Card key={level}>
              <CardHeader>
                <CardTitle>{t(`Levels.${level}`)}</CardTitle>
                <CardDescription>{t(`Dungeons.${level}`)}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </Section>
    </main>
  );
}
