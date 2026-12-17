import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { BestiaryPreview } from "@/components/bestiary/bestiary-preview";
import { DungeonList } from "@/components/home/dungeon-list";
import { HomeHero } from "@/components/home/home-hero";
import { LatestReviews, LatestReviewsSkeleton } from "@/components/home/latest-reviews";
import { LiveCabinet, LiveCabinetSkeleton } from "@/components/home/live-cabinet";
import { StatsBand, StatsBandFrame, StatsBandSkeleton } from "@/components/home/stats-band";
import { TopFive, TopFiveSkeleton } from "@/components/home/top-five";
import { SectionTitle } from "@/components/layout/page-header";
import { MemberList } from "@/components/team/member-list";
import { Link } from "@/i18n/navigation";

async function SeeAll({ href }: { href: string }) {
  const t = await getTranslations("Common");
  return (
    <Link href={href} className="font-display text-sm tracking-[0.3em] text-muted-foreground uppercase hover:text-primary">
      {t("seeAll")} →
    </Link>
  );
}

export default async function HomePage() {
  const [t, tt] = await Promise.all([getTranslations("Home"), getTranslations("Team")]);

  return (
    <main className="overflow-x-clip">
      <HomeHero />

      <StatsBandFrame>
        <Suspense fallback={<StatsBandSkeleton />}>
          <StatsBand />
        </Suspense>
      </StatsBandFrame>

      <div className="mx-auto flex max-w-6xl flex-col gap-24 px-4 py-20">
        <div className="grid gap-16 lg:grid-cols-[3fr_2fr]">
          <section>
            <SectionTitle action={<SeeAll href="/leaderboard" />}>{t("topTitle")}</SectionTitle>
            <Suspense fallback={<TopFiveSkeleton />}>
              <TopFive />
            </Suspense>
          </section>
          <Suspense fallback={<LiveCabinetSkeleton />}>
            <LiveCabinet />
          </Suspense>
        </div>

        <section>
          <SectionTitle action={<SeeAll href="/bestiary" />}>{t("bestiaryTitle")}</SectionTitle>
          <BestiaryPreview />
        </section>

        <section>
          <SectionTitle action={<SeeAll href="/levels" />}>{t("pitchTitle")}</SectionTitle>
          <DungeonList />
        </section>

        <section>
          <SectionTitle action={<SeeAll href="/reviews" />}>{t("reviewsTitle")}</SectionTitle>
          <Suspense fallback={<LatestReviewsSkeleton />}>
            <LatestReviews />
          </Suspense>
        </section>

        <section>
          <SectionTitle action={<SeeAll href="/team" />}>{t("teamTitle")}</SectionTitle>
          <MemberList compact label={(name) => tt("linkedin", { name })} />
        </section>
      </div>
    </main>
  );
}
