import { type AdminPeriod, adminStatsSchema } from "@ironrune/shared";
import { Button } from "@ironrune/ui/components/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { ClipboardListIcon, ClockIcon, ExternalLinkIcon, Gamepad2Icon, TrophyIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { BreakdownList } from "@/components/admin/breakdown-list";
import { PeriodTabs } from "@/components/admin/period-tabs";
import { CabinetList } from "@/components/admin/stats/cabinet-list";
import { GamesChart } from "@/components/admin/stats/games-chart";
import { LevelFunnel } from "@/components/admin/stats/level-funnel";
import { adminGet, requireCurrentAdmin } from "@/lib/admin-api";
import { DELTA_FORMAT, parsePeriod, relativeDelta } from "@/lib/admin-format";
import { durationParts } from "@/lib/duration";
import { SURVEY_EDIT_URL } from "@/lib/project";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.overview");
  return { title: t("title") };
}

type SearchParams = PageProps<"/[locale]/admin">["searchParams"];

async function Overview({ days }: { days: AdminPeriod }) {
  const [t, format, stats] = await Promise.all([
    getTranslations(),
    getFormatter(),
    adminGet(`/stats?days=${days}`, adminStatsSchema),
  ]);
  const now = new Date();
  const { totals } = stats;
  const delta = ({ current, previous }: { current: number; previous: number }) => {
    const value = relativeDelta(current, previous);
    return { delta: value, deltaLabel: value === null ? undefined : format.number(value, DELTA_FORMAT) };
  };
  const rateDelta = totals.completionRate.previous === 0 ? null : totals.completionRate.current - totals.completionRate.previous;
  const hours = format.number(totals.playTimeMs / 3_600_000, {
    style: "unit",
    unit: "hour",
    unitDisplay: "short",
    maximumFractionDigits: 1,
  });

  return (
    <>
      <KpiGrid>
        <KpiCard
          icon={Gamepad2Icon}
          tone={1}
          label={t("Admin.overview.games")}
          value={format.number(totals.games.current)}
          {...delta(totals.games)}
          caption={t("Admin.overview.gamesCaption", {
            best: totals.bestScore === null ? "none" : format.number(totals.bestScore),
          })}
          trend={stats.daily.map((d) => d.games)}
        />
        <KpiCard
          icon={UsersIcon}
          tone={4}
          label={t("Admin.overview.players")}
          value={format.number(totals.players.current)}
          {...delta(totals.players)}
          caption={t("Admin.overview.playersCaption")}
        />
        <KpiCard
          icon={ClockIcon}
          tone={3}
          label={t("Admin.overview.avgDuration")}
          value={totals.avgDurationMs.current ? t("Admin.duration", durationParts(totals.avgDurationMs.current)) : "—"}
          {...delta(totals.avgDurationMs)}
          caption={t("Admin.overview.durationCaption", { time: hours })}
        />
        <KpiCard
          icon={TrophyIcon}
          tone={2}
          label={t("Admin.overview.completionRate")}
          value={format.number(totals.completionRate.current, { style: "percent", maximumFractionDigits: 0 })}
          delta={rateDelta}
          deltaLabel={
            rateDelta === null
              ? undefined
              : `${format.number(rateDelta * 100, { signDisplay: "exceptZero", maximumFractionDigits: 0 })} pt`
          }
          caption={t("Admin.overview.completionCaption")}
          trend={stats.daily.map((d) => d.completed)}
        />
      </KpiGrid>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("Admin.overview.chartTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <GamesChart daily={stats.daily} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminSection title={t("Admin.overview.levels")} className="lg:col-span-2">
          <Card className="py-2">
            <CardContent className="px-2">
              <LevelFunnel levels={stats.levels} />
            </CardContent>
          </Card>
        </AdminSection>
        <AdminSection title={t("Admin.overview.cabinets")}>
          <Card className="p-4">
            <CabinetList cabinets={stats.cabinets} now={now} />
          </Card>
        </AdminSection>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <AdminSection title={t("Admin.overview.deaths")}>
          <Card className="p-3">
            <BreakdownList
              empty={t("Admin.overview.noData")}
              items={stats.deaths.map((d) => ({ key: d.source, label: t(`Foes.${d.source}`), value: d.deaths }))}
            />
          </Card>
        </AdminSection>
        <AdminSection title={t("Admin.overview.abilities")}>
          <Card className="p-3">
            <BreakdownList
              empty={t("Admin.overview.noData")}
              items={stats.abilities.map((a) => ({ key: a.ability, label: t(`Admin.abilities.${a.ability}`), value: a.uses }))}
            />
          </Card>
        </AdminSection>
        <AdminSection title={t("Admin.overview.outcomes")}>
          <Card className="p-3">
            <BreakdownList
              empty={t("Admin.overview.noData")}
              items={stats.outcomes.map((o) => ({
                key: o.outcome ?? "in_progress",
                label: o.outcome ? t(`SessionOutcomes.${o.outcome}`) : t("Admin.overview.inProgress"),
                value: o.games,
              }))}
            />
          </Card>
        </AdminSection>
      </div>
    </>
  );
}

function OverviewSkeleton() {
  return (
    <>
      <KpiGrid>
        {Array.from({ length: 4 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      <Skeleton className="h-80" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
      </div>
    </>
  );
}

async function Welcome() {
  const [t, admin] = await Promise.all([getTranslations("Admin.overview"), requireCurrentAdmin()]);
  return <>{t("description", { name: admin.name })}</>;
}

async function Period({ searchParams }: { searchParams: SearchParams }) {
  return <PeriodTabs pathname="/admin" current={parsePeriod((await searchParams).days)} />;
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  return <Overview days={parsePeriod((await searchParams).days)} />;
}

export default async function AdminOverviewPage({ searchParams }: PageProps<"/[locale]/admin">) {
  const t = await getTranslations("Admin.overview");
  return (
    <AdminPage
      title={t("title")}
      description={
        <Suspense fallback={<Skeleton className="h-4 w-64" />}>
          <Welcome />
        </Suspense>
      }
      actions={
        <Suspense fallback={<Skeleton className="h-9 w-44" />}>
          <Period searchParams={searchParams} />
        </Suspense>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardListIcon className="size-4 text-muted-foreground" />
            {t("surveyTitle")}
          </CardTitle>
          <CardDescription>{t("surveyText")}</CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              <a href={SURVEY_EDIT_URL} target="_blank" rel="noopener">
                <ExternalLinkIcon />
                {t("surveyOpen")}
              </a>
            </Button>
          </CardAction>
        </CardHeader>
      </Card>
      <Suspense fallback={<OverviewSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
