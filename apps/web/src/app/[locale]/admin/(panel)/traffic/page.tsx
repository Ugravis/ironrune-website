import { type AdminPeriod, trafficReportSchema } from "@ironrune/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import { EyeIcon, FileTextIcon, LayersIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { BreakdownList } from "@/components/admin/breakdown-list";
import { PeriodTabs } from "@/components/admin/period-tabs";
import { TrafficChart } from "@/components/admin/traffic/traffic-chart";
import { adminGet } from "@/lib/admin-api";
import { DELTA_FORMAT, parsePeriod, relativeDelta } from "@/lib/admin-format";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.traffic");
  return { title: t("title") };
}

type SearchParams = PageProps<"/[locale]/admin/traffic">["searchParams"];

async function Traffic({ days }: { days: AdminPeriod }) {
  const [t, format, report] = await Promise.all([
    getTranslations("Admin.traffic"),
    getFormatter(),
    adminGet(`/traffic?days=${days}`, trafficReportSchema),
  ]);
  const { totals } = report;
  const viewsDelta = relativeDelta(totals.views, totals.previousViews);
  const visitsDelta = relativeDelta(totals.visits, totals.previousVisits);
  const top = report.topPages[0];

  return (
    <>
      <KpiGrid>
        <KpiCard
          icon={EyeIcon}
          tone={1}
          label={t("views")}
          value={format.number(totals.views)}
          delta={viewsDelta}
          deltaLabel={viewsDelta === null ? undefined : format.number(viewsDelta, DELTA_FORMAT)}
          caption={t("viewsCaption", { count: totals.previousViews })}
          trend={report.daily.map((d) => d.views)}
        />
        <KpiCard
          icon={UsersIcon}
          tone={2}
          label={t("visits")}
          value={format.number(totals.visits)}
          delta={visitsDelta}
          deltaLabel={visitsDelta === null ? undefined : format.number(visitsDelta, DELTA_FORMAT)}
          caption={t("visitsCaption")}
          trend={report.daily.map((d) => d.visits)}
        />
        <KpiCard
          icon={LayersIcon}
          tone={3}
          label={t("viewsPerVisit")}
          value={totals.visits ? format.number(totals.views / totals.visits, { maximumFractionDigits: 1 }) : t("none")}
          caption={t("perVisitCaption", { views: totals.views, visits: totals.visits })}
        />
        <KpiCard
          icon={FileTextIcon}
          tone={4}
          label={t("topPage")}
          value={<span className="block max-w-full truncate text-2xl">{top?.path ?? t("none")}</span>}
          caption={t("topPageCaption", { count: top?.views ?? 0 })}
        />
      </KpiGrid>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("chartTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <TrafficChart daily={report.daily} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminSection title={t("pages")} className="lg:col-span-2">
          <Card className="py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("path")}</TableHead>
                  <TableHead className="text-right">{t("views")}</TableHead>
                  <TableHead className="text-right">{t("visits")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.topPages.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                      {t("noData")}
                    </TableCell>
                  </TableRow>
                )}
                {report.topPages.map((page) => (
                  <TableRow key={page.path}>
                    <TableCell className="max-w-48 truncate font-mono text-xs">{page.path}</TableCell>
                    <TableCell className="text-right tabular-nums">{format.number(page.views)}</TableCell>
                    <TableCell className="text-right tabular-nums">{format.number(page.visits)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </AdminSection>
        <AdminSection title={t("referrers")}>
          <Card className="p-3">
            <BreakdownList
              empty={t("noReferrers")}
              items={report.referrers.map((r) => ({ key: r.host, label: r.host, value: r.views }))}
            />
          </Card>
        </AdminSection>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <AdminSection title={t("devices")}>
          <Card className="p-3">
            <BreakdownList
              empty={t("noData")}
              items={report.devices.map((d) => ({ key: d.device, label: t(`deviceNames.${d.device}`), value: d.views }))}
            />
          </Card>
        </AdminSection>
        <AdminSection title={t("locales")}>
          <Card className="p-3">
            <BreakdownList
              empty={t("noData")}
              items={report.locales.map((l) => ({
                key: l.locale,
                label: l.locale === "fr" || l.locale === "en" ? t(`localeNames.${l.locale}`) : l.locale,
                value: l.views,
              }))}
            />
          </Card>
        </AdminSection>
      </div>
    </>
  );
}

function TrafficSkeleton() {
  return (
    <>
      <KpiGrid>
        {Array.from({ length: 4 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      <Skeleton className="h-96" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </>
  );
}

async function Period({ searchParams }: { searchParams: SearchParams }) {
  const days = parsePeriod((await searchParams).days);
  return <PeriodTabs pathname="/admin/traffic" current={days} />;
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const days = parsePeriod((await searchParams).days);
  return <Traffic days={days} />;
}

export default async function TrafficPage({ searchParams }: PageProps<"/[locale]/admin/traffic">) {
  const t = await getTranslations("Admin.traffic");
  return (
    <AdminPage
      title={t("title")}
      description={t("description")}
      actions={
        <Suspense fallback={<Skeleton className="h-9 w-44" />}>
          <Period searchParams={searchParams} />
        </Suspense>
      }
    >
      <Suspense fallback={<TrafficSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
