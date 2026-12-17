import { adminGamesQuerySchema, adminGamesResponseSchema, SESSION_OUTCOMES } from "@ironrune/shared";
import { Badge } from "@ironrune/ui/components/badge";
import { Button } from "@ironrune/ui/components/button";
import { Card } from "@ironrune/ui/components/card";
import { Input } from "@ironrune/ui/components/input";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import { CalendarDaysIcon, ClockIcon, DownloadIcon, RadioIcon, SearchIcon, StarIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { DeleteGameButton } from "@/components/admin/games/delete-game-button";
import { LinkTabs } from "@/components/admin/link-tabs";
import { Pagination } from "@/components/admin/pagination";
import { withBasePath } from "@/env";
import { Link } from "@/i18n/navigation";
import { adminGet } from "@/lib/admin-api";
import { durationParts } from "@/lib/duration";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.games");
  return { title: t("title") };
}

const PATH = "/admin/games";
type SearchParams = PageProps<"/[locale]/admin/games">["searchParams"];
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function Games({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = adminGamesQuerySchema.catch({ outcome: "all", page: 1 }).parse({
    outcome: first(params.outcome),
    tag: first(params.tag) || undefined,
    page: first(params.page),
  });
  const search = new URLSearchParams({ outcome: query.outcome, page: String(query.page) });
  if (query.tag) search.set("tag", query.tag);
  const [t, format, data] = await Promise.all([
    getTranslations(),
    getFormatter(),
    adminGet(`/games?${search}`, adminGamesResponseSchema),
  ]);
  const { summary } = data;
  const exportSearch = new URLSearchParams({ outcome: query.outcome });
  if (query.tag) exportSearch.set("tag", query.tag);

  return (
    <>
      <KpiGrid>
        <KpiCard
          icon={CalendarDaysIcon}
          tone={1}
          label={t("Admin.games.today")}
          value={format.number(summary.today)}
          caption={t("Admin.games.todayCaption")}
        />
        <KpiCard
          icon={RadioIcon}
          tone={3}
          label={t("Admin.games.inProgress")}
          value={format.number(summary.inProgress)}
          caption={t("Admin.games.inProgressCaption")}
        />
        <KpiCard
          icon={StarIcon}
          tone={2}
          label={t("Admin.games.avgScore")}
          value={summary.avgScore === null ? "—" : format.number(summary.avgScore)}
          caption={t("Admin.games.avgScoreCaption")}
        />
        <KpiCard
          icon={ClockIcon}
          tone={4}
          label={t("Admin.games.avgDuration")}
          value={summary.avgDurationMs === null ? "—" : t("Admin.duration", durationParts(summary.avgDurationMs))}
          caption={t("Admin.games.avgDurationCaption")}
        />
      </KpiGrid>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <LinkTabs
          label={t("Admin.games.filter")}
          items={(["all", ...SESSION_OUTCOMES, "in_progress"] as const).map((outcome) => ({
            key: outcome,
            label:
              outcome === "all"
                ? t("Admin.games.all")
                : outcome === "in_progress"
                  ? t("Admin.games.inProgress")
                  : t(`SessionOutcomes.${outcome}`),
            href: { pathname: PATH, query: { outcome, ...(query.tag ? { tag: query.tag } : {}) } },
            active: outcome === query.outcome,
          }))}
        />
        <div className="flex flex-wrap items-center gap-2">
          <form action="" className="flex items-center gap-2">
            <input type="hidden" name="outcome" value={query.outcome} />
            <Input
              name="tag"
              defaultValue={query.tag}
              placeholder="ABC"
              aria-label={t("Admin.games.searchTag")}
              maxLength={3}
              className="w-24 font-mono"
            />
            <Button type="submit" variant="outline" size="sm">
              <SearchIcon />
              {t("Admin.games.search")}
            </Button>
          </form>
          <Button asChild variant="outline" size="sm">
            {/* Plain link: a route handler answers with the file, not a page. */}
            <a href={withBasePath(`/api/admin/games/export?${exportSearch}`)} download>
              <DownloadIcon />
              {t("Admin.games.export")}
            </a>
          </Button>
        </div>
      </div>

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Admin.games.date")}</TableHead>
              <TableHead>{t("Admin.games.tag")}</TableHead>
              <TableHead>{t("Admin.games.outcome")}</TableHead>
              <TableHead className="text-right">{t("Admin.games.score")}</TableHead>
              <TableHead className="hidden text-right md:table-cell">{t("Admin.games.duration")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("Admin.games.levels")}</TableHead>
              <TableHead className="hidden xl:table-cell">{t("Admin.games.cabinet")}</TableHead>
              <TableHead className="w-0">
                <span className="sr-only">{t("Admin.common.actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  {t("Admin.games.noGames")}
                </TableCell>
              </TableRow>
            )}
            {data.items.map((game) => (
              <TableRow key={game.id} className="relative">
                <TableCell>
                  {/* Stretched link: the whole row opens the game. */}
                  <Link
                    href={`${PATH}/${game.id}`}
                    className="after:absolute after:inset-0 hover:underline focus-visible:outline-none"
                  >
                    {format.dateTime(new Date(game.startedAt), { dateStyle: "short", timeStyle: "short" })}
                  </Link>
                </TableCell>
                <TableCell className="font-mono">
                  {game.playerTag ?? <span className="font-sans text-muted-foreground">{t("Admin.games.noTag")}</span>}
                  {game.tagHidden && (
                    <Badge variant="outline" className="ml-2 font-sans">
                      {t("Admin.games.tagHiddenBadge")}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {game.outcome ? (
                    t(`SessionOutcomes.${game.outcome}`)
                  ) : (
                    <Badge variant="secondary">{t("Admin.games.inProgressBadge")}</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {game.finalScore === null ? "—" : format.number(game.finalScore)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">
                  {game.durationMs === null ? "—" : t("Admin.duration", durationParts(game.durationMs))}
                </TableCell>
                <TableCell className="hidden text-muted-foreground lg:table-cell">
                  {game.levels.map((level) => t(`Levels.${level}`)).join(" → ")}
                </TableCell>
                <TableCell className="hidden text-muted-foreground xl:table-cell">{game.cabinet}</TableCell>
                {/* Above the stretched link. */}
                <TableCell className="relative z-10 py-1 text-right">
                  <DeleteGameButton id={game.id} tag={game.playerTag} compact />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Pagination
        pathname={PATH}
        query={{ outcome: query.outcome, tag: query.tag }}
        page={data.page}
        total={data.total}
        pageSize={data.pageSize}
      />
    </>
  );
}

function GamesSkeleton() {
  return (
    <>
      <KpiGrid>
        {Array.from({ length: 4 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      <Skeleton className="h-9 w-96" />
      <Skeleton className="h-[480px]" />
    </>
  );
}

export default async function GamesPage({ searchParams }: PageProps<"/[locale]/admin/games">) {
  const t = await getTranslations("Admin.games");
  return (
    <AdminPage title={t("title")} description={t("description")}>
      <Suspense fallback={<GamesSkeleton />}>
        <Games searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
