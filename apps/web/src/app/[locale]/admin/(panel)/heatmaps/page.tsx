import { adminHeatmapQuerySchema, adminHeatmapSchema, HEATMAP_LAYERS, LEVELS } from "@ironrune/shared";
import { Card } from "@ironrune/ui/components/card";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import { FlameIcon, MapPinIcon, RouteIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { HeatmapGrid } from "@/components/admin/heatmap/heatmap-grid";
import { LinkTabs } from "@/components/admin/link-tabs";
import { PeriodTabs } from "@/components/admin/period-tabs";
import { adminGet } from "@/lib/admin-api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.heatmaps");
  return { title: t("title") };
}

const PATH = "/admin/heatmaps";
const HOTSPOTS = 8;
type SearchParams = PageProps<"/[locale]/admin/heatmaps">["searchParams"];
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function parseQuery(searchParams: SearchParams) {
  const params = await searchParams;
  return adminHeatmapQuerySchema
    .catch({ level: "lobby", layer: "presence", days: 30 })
    .parse({ level: first(params.level), layer: first(params.layer), days: first(params.days) });
}

async function Heatmap({ searchParams }: { searchParams: SearchParams }) {
  const query = await parseQuery(searchParams);
  const search = new URLSearchParams({ level: query.level, layer: query.layer, days: String(query.days) });
  const [t, format, map] = await Promise.all([
    getTranslations(),
    getFormatter(),
    adminGet(`/heatmap?${search}`, adminHeatmapSchema),
  ]);
  const link = (patch: Record<string, string>) => ({
    pathname: PATH,
    query: { level: query.level, layer: query.layer, days: String(query.days), ...patch },
  });
  const levelName = t(`Levels.${query.level}`);
  const layerName = t(`Admin.heatmaps.layers.${query.layer}`);
  const hotspots = [...map.cells].sort((a, b) => b[2] - a[2]).slice(0, HOTSPOTS);
  const coord = (value: number) => format.number(value, { maximumFractionDigits: 1 });

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <LinkTabs
          label={t("Admin.heatmaps.level")}
          items={LEVELS.map((level) => ({
            key: level,
            label: t(`Levels.${level}`),
            href: link({ level }),
            active: level === query.level,
          }))}
        />
        <LinkTabs
          label={t("Admin.heatmaps.layer")}
          items={HEATMAP_LAYERS.map((layer) => ({
            key: layer,
            label: t(`Admin.heatmaps.layers.${layer}`),
            href: link({ layer }),
            active: layer === query.layer,
          }))}
        />
      </div>

      <KpiGrid>
        <KpiCard
          icon={RouteIcon}
          tone={1}
          label={t("Admin.heatmaps.runs")}
          value={format.number(map.runs)}
          caption={t("Admin.heatmaps.runsCaption", { level: levelName })}
        />
        <KpiCard
          icon={MapPinIcon}
          tone={2}
          label={t("Admin.heatmaps.points")}
          value={format.number(map.points)}
          caption={t(`Admin.heatmaps.pointsCaption.${query.layer}`)}
        />
        <KpiCard
          icon={FlameIcon}
          tone={3}
          label={t("Admin.heatmaps.hottest")}
          value={format.number(map.maxCount)}
          caption={t("Admin.heatmaps.hottestCaption", {
            size: format.number(map.cellSize, { maximumFractionDigits: 1 }),
          })}
        />
      </KpiGrid>

      <AdminSection title={t("Admin.heatmaps.mapTitle", { layer: layerName, level: levelName })}>
        {map.points === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            {t("Admin.heatmaps.empty")}
          </div>
        ) : (
          <HeatmapGrid map={map} label={t("Admin.heatmaps.mapTitle", { layer: layerName, level: levelName })} />
        )}
      </AdminSection>

      {hotspots.length > 0 && map.bounds && (
        <AdminSection title={t("Admin.heatmaps.hotspots")}>
          <Card className="py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>{t("Admin.heatmaps.xRange")}</TableHead>
                  <TableHead>{t("Admin.heatmaps.zRange")}</TableHead>
                  <TableHead className="text-right">{t("Admin.heatmaps.count")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hotspots.map(([col, row, count], i) => {
                  const x = map.bounds!.minX + col * map.cellSize;
                  const z = map.bounds!.minZ + row * map.cellSize;
                  return (
                    <TableRow key={`${col}:${row}`}>
                      <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {coord(x)} → {coord(x + map.cellSize)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {coord(z)} → {coord(z + map.cellSize)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{format.number(count)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </AdminSection>
      )}
    </>
  );
}

function HeatmapSkeleton() {
  return (
    <>
      <Skeleton className="h-9 w-full max-w-2xl" />
      <KpiGrid>
        {Array.from({ length: 3 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      <Skeleton className="aspect-video w-full" />
    </>
  );
}

async function Period({ searchParams }: { searchParams: SearchParams }) {
  const query = await parseQuery(searchParams);
  return <PeriodTabs pathname={PATH} current={query.days} query={{ level: query.level, layer: query.layer }} />;
}

export default async function HeatmapsPage({ searchParams }: PageProps<"/[locale]/admin/heatmaps">) {
  const t = await getTranslations("Admin.heatmaps");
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
      <Suspense fallback={<HeatmapSkeleton />}>
        <Heatmap searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
