import { LEADERBOARD_PERIODS, leaderboardPeriodSchema, levelSchema } from "@ironrune/shared";
import { Button } from "@ironrune/ui/components/button";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { type ReactNode, Suspense } from "react";
import { PageHeader, Unavailable } from "@/components/layout/page-header";
import { LeaderboardTable, LeaderboardTableSkeleton } from "@/components/leaderboard/leaderboard-table";
import { Link } from "@/i18n/navigation";
import { getLeaderboard } from "@/lib/api";
import { DUNGEONS } from "@/lib/levels";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Leaderboard");
  return { title: t("title"), description: t("description") };
}

type SearchParams = PageProps<"/[locale]/leaderboard">["searchParams"];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function parseFilters(searchParams: SearchParams) {
  const params = await searchParams;
  const level = levelSchema.safeParse(first(params.level));
  const period = leaderboardPeriodSchema.safeParse(first(params.period));
  return {
    level: level.success && level.data !== "lobby" ? level.data : undefined,
    period: period.success ? period.data : "all",
  } as const;
}

function FilterLink({ active, href, children }: { active: boolean; href: { query: Record<string, string> }; children: ReactNode }) {
  return (
    <Button size="sm" variant={active ? "secondary" : "ghost"} asChild>
      <Link href={{ pathname: "/leaderboard", ...href }} aria-current={active ? "page" : undefined} scroll={false}>
        {children}
      </Link>
    </Button>
  );
}

async function Filters({ searchParams }: { searchParams: SearchParams }) {
  const [t, { level, period }] = await Promise.all([getTranslations(), parseFilters(searchParams)]);
  const query = (next: { level?: string; period?: string }) => {
    const merged = { level, period, ...next };
    return {
      query: Object.fromEntries(
        Object.entries(merged).filter((entry): entry is [string, string] => !!entry[1] && entry[1] !== "all"),
      ),
    };
  };

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label={t("Leaderboard.scope")} className="flex flex-wrap gap-1">
        <FilterLink active={!level} href={query({ level: undefined })}>
          {t("Leaderboard.global")}
        </FilterLink>
        {DUNGEONS.map((l) => (
          <FilterLink key={l} active={level === l} href={query({ level: l })}>
            {t(`Levels.${l}`)}
          </FilterLink>
        ))}
      </nav>
      <nav aria-label={t("Leaderboard.period")} className="flex flex-wrap gap-1">
        {LEADERBOARD_PERIODS.map((p) => (
          <FilterLink key={p} active={period === p} href={query({ period: p })}>
            {t(`Leaderboard.periods.${p}`)}
          </FilterLink>
        ))}
      </nav>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const [t, filters] = await Promise.all([getTranslations("Common"), parseFilters(searchParams)]);
  const board = await getLeaderboard({ ...filters, limit: 50 });
  return board ? <LeaderboardTable entries={board.entries} /> : <Unavailable>{t("unavailable")}</Unavailable>;
}

export default async function LeaderboardPage({ searchParams }: PageProps<"/[locale]/leaderboard">) {
  const t = await getTranslations("Leaderboard");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12">
      <PageHeader title={t("title")} description={t("description")} />
      <Suspense fallback={<div className="h-20" />}>
        <Filters searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<LeaderboardTableSkeleton rows={10} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
