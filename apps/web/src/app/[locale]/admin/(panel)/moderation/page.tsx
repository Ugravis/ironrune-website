import {
  adminConfigSchema,
  adminReviewsQuerySchema,
  adminReviewsResponseSchema,
  adminTagsQuerySchema,
  adminTagsResponseSchema,
  bannedTagsResponseSchema,
  REVIEW_STATUSES,
} from "@ironrune/shared";
import { Badge } from "@ironrune/ui/components/badge";
import { Button } from "@ironrune/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { Input } from "@ironrune/ui/components/input";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Stars } from "@ironrune/ui/components/stars";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import { BanIcon, CheckCircle2Icon, ClockIcon, EyeOffIcon, SearchIcon, XCircleIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { LinkTabs } from "@/components/admin/link-tabs";
import { BanTagForm } from "@/components/admin/moderation/ban-tag-form";
import { ReviewActions, TagVisibilityButton, UnbanButton } from "@/components/admin/moderation/moderation-buttons";
import { Pagination } from "@/components/admin/pagination";
import { Link } from "@/i18n/navigation";
import { adminGet } from "@/lib/admin-api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.moderation");
  return { title: t("title") };
}

const PATH = "/admin/moderation";
type SearchParams = Awaited<PageProps<"/[locale]/admin/moderation">["searchParams"]>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function Reviews({ params }: { params: SearchParams }) {
  const query = adminReviewsQuerySchema.catch({ status: "all", page: 1 }).parse({
    status: first(params.status),
    page: first(params.page),
  });
  const [t, format, data, config] = await Promise.all([
    getTranslations("Admin.moderation"),
    getFormatter(),
    adminGet(`/reviews?status=${query.status}&page=${query.page}`, adminReviewsResponseSchema),
    adminGet("/config", adminConfigSchema),
  ]);
  const premoderation = config.items.find((item) => item.key === "site.reviews.premoderation")?.value === true;

  return (
    <>
      <KpiGrid className="xl:grid-cols-3">
        <KpiCard
          icon={ClockIcon}
          tone={3}
          label={t("pending")}
          value={format.number(data.counts.pending)}
          caption={t("pendingCaption", { premoderation: String(premoderation) })}
        />
        <KpiCard
          icon={CheckCircle2Icon}
          tone={2}
          label={t("approved")}
          value={format.number(data.counts.approved)}
          caption={t("approvedCaption", {
            average: data.averageRating === null ? "none" : format.number(data.averageRating),
          })}
        />
        <KpiCard
          icon={XCircleIcon}
          tone={5}
          label={t("rejected")}
          value={format.number(data.counts.rejected)}
          caption={t("rejectedCaption")}
        />
      </KpiGrid>

      <LinkTabs
        label={t("filter")}
        items={(["all", ...REVIEW_STATUSES] as const).map((status) => ({
          key: status,
          label: status === "all" ? t("all") : `${t(`status.${status}`)} · ${data.counts[status]}`,
          href: { pathname: PATH, query: { tab: "reviews", status } },
          active: status === query.status,
        }))}
      />

      {data.items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((review) => (
            <li key={review.id}>
              <Card className="gap-3 p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                  <Stars value={review.rating} label={t("stars", { value: review.rating })} className="h-4" />
                  <span className="font-medium">
                    {review.playerTag ? (
                      <span className="font-mono">{review.playerTag}</span>
                    ) : (
                      (review.authorName ?? t("guest"))
                    )}
                  </span>
                  {review.tagHidden && <Badge variant="outline">{t("hiddenTag")}</Badge>}
                  <Badge variant={review.status === "approved" ? "secondary" : review.status === "pending" ? "default" : "outline"}>
                    {t(`status.${review.status}`)}
                  </Badge>
                  <span className="text-muted-foreground">
                    {format.dateTime(new Date(review.createdAt), { dateStyle: "medium", timeStyle: "short" })} ·{" "}
                    {review.locale.toUpperCase()}
                  </span>
                  {review.sessionId && (
                    <Link href={`/admin/games/${review.sessionId}`} className="text-primary underline-offset-4 hover:underline">
                      {t("game")}
                    </Link>
                  )}
                </div>
                <p className="text-sm whitespace-pre-line">{review.body}</p>
                <ReviewActions id={review.id} status={review.status} />
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        pathname={PATH}
        query={{ tab: "reviews", status: query.status }}
        page={data.page}
        total={data.total}
        pageSize={data.pageSize}
      />
    </>
  );
}

async function Tags({ params }: { params: SearchParams }) {
  const query = adminTagsQuerySchema.catch({ page: 1 }).parse({
    q: first(params.q) || undefined,
    hidden: first(params.hidden),
    page: first(params.page),
  });
  const search = new URLSearchParams({ page: String(query.page) });
  if (query.q) search.set("q", query.q);
  if (query.hidden !== undefined) search.set("hidden", String(query.hidden));
  const [t, format, games, banned] = await Promise.all([
    getTranslations("Admin.moderation"),
    getFormatter(),
    adminGet(`/tags?${search}`, adminTagsResponseSchema),
    adminGet("/banned-tags", bannedTagsResponseSchema),
  ]);

  return (
    <>
      <KpiGrid className="xl:grid-cols-2">
        <KpiCard
          icon={EyeOffIcon}
          tone={1}
          label={t("hiddenGames")}
          value={format.number(games.hiddenCount)}
          caption={t("hiddenGamesCaption")}
        />
        <KpiCard
          icon={BanIcon}
          tone={5}
          label={t("bannedCount")}
          value={format.number(banned.items.length)}
          caption={t("bannedCaption")}
        />
      </KpiGrid>

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminSection title={t("tag")} className="lg:col-span-2">
          <form action="" className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="tab" value="tags" />
            <Input
              name="q"
              defaultValue={query.q}
              placeholder={t("searchPlaceholder")}
              aria-label={t("search")}
              maxLength={3}
              className="w-28 font-mono uppercase"
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" name="hidden" value="true" defaultChecked={query.hidden === true} className="accent-primary" />
              {t("onlyHidden")}
            </label>
            <Button type="submit" variant="outline" size="sm">
              <SearchIcon />
              {t("searchSubmit")}
            </Button>
          </form>
          <Card className="py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("tag")}</TableHead>
                  <TableHead className="text-right">{t("score")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("date")}</TableHead>
                  <TableHead>{t("visibility")}</TableHead>
                  <TableHead className="text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {games.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                      {t("noGames")}
                    </TableCell>
                  </TableRow>
                )}
                {games.items.map((game) => (
                  <TableRow key={game.sessionId}>
                    <TableCell>
                      <Link href={`/admin/games/${game.sessionId}`} className="font-mono font-medium hover:underline">
                        {game.playerTag}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {game.finalScore === null ? "—" : format.number(game.finalScore)}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {game.endedAt ? format.dateTime(new Date(game.endedAt), { dateStyle: "medium" }) : t("inProgress")}
                    </TableCell>
                    <TableCell>
                      {game.banned ? (
                        <Badge variant="destructive">{t("banned")}</Badge>
                      ) : game.tagHidden ? (
                        <Badge variant="outline">{t("hidden")}</Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">{t("visible")}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!game.banned && <TagVisibilityButton sessionId={game.sessionId} hidden={game.tagHidden} />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Pagination
            pathname={PATH}
            query={{ tab: "tags", q: query.q, hidden: query.hidden === undefined ? undefined : String(query.hidden) }}
            page={games.page}
            total={games.total}
            pageSize={games.pageSize}
          />
        </AdminSection>

        <AdminSection title={t("bannedTitle")}>
          <Card>
            <CardHeader className="sr-only">
              <CardTitle>{t("bannedTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <BanTagForm />
              {banned.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("bannedEmpty")}</p>
              ) : (
                <ul className="flex flex-col divide-y">
                  {banned.items.map((item) => (
                    <li key={item.tag} className="flex items-center justify-between gap-2 py-2 text-sm">
                      <span>
                        <span className="font-mono font-medium">{item.tag}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {format.dateTime(new Date(item.createdAt), { dateStyle: "medium" })}
                          {item.createdBy && ` · ${t("bannedBy", { by: item.createdBy })}`}
                        </span>
                      </span>
                      <UnbanButton tag={item.tag} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </AdminSection>
      </div>
    </>
  );
}

function ModerationSkeleton() {
  return (
    <>
      <KpiGrid className="xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      <Skeleton className="h-9 w-80" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-32" />
      ))}
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[locale]/admin/moderation">["searchParams"] }) {
  const [t, params] = await Promise.all([getTranslations("Admin.moderation"), searchParams]);
  const tab = first(params.tab) === "tags" ? "tags" : "reviews";
  return (
    <>
      <LinkTabs
        label={t("tabs.label")}
        items={(["reviews", "tags"] as const).map((key) => ({
          key,
          label: t(`tabs.${key}`),
          href: { pathname: PATH, query: { tab: key } },
          active: key === tab,
        }))}
      />
      {tab === "tags" ? <Tags params={params} /> : <Reviews params={params} />}
    </>
  );
}

export default async function ModerationPage({ searchParams }: PageProps<"/[locale]/admin/moderation">) {
  const t = await getTranslations("Admin.moderation");
  return (
    <AdminPage title={t("title")} description={t("description")}>
      <Suspense fallback={<ModerationSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
