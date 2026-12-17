import { adminGameDetailSchema, idParamsSchema, MAX_DETAIL_EVENTS } from "@ironrune/shared";
import { Badge } from "@ironrune/ui/components/badge";
import { Button } from "@ironrune/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { KpiCard, KpiCardSkeleton, KpiGrid } from "@ironrune/ui/components/kpi-card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Stars } from "@ironrune/ui/components/stars";
import { ArrowLeftIcon, ClockIcon, ExternalLinkIcon, FlagIcon, SkullIcon, StarIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { DeleteGameButton } from "@/components/admin/games/delete-game-button";
import { EventsTable } from "@/components/admin/games/events-table";
import { PathMap } from "@/components/admin/games/path-map";
import { RunTimeline } from "@/components/admin/games/run-timeline";
import { ReviewActions, TagVisibilityButton } from "@/components/admin/moderation/moderation-buttons";
import { Link } from "@/i18n/navigation";
import { AdminApiError, adminGet } from "@/lib/admin-api";
import { durationParts } from "@/lib/duration";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.games");
  return { title: t("title") };
}

type Params = PageProps<"/[locale]/admin/games/[id]">["params"];

async function getGame(id: string) {
  if (!idParamsSchema.safeParse({ id }).success) notFound();
  try {
    return await adminGet(`/games/${id}`, adminGameDetailSchema);
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 404) notFound();
    throw error;
  }
}

async function Game({ params }: { params: Params }) {
  const { id } = await params;
  const [t, format, game] = await Promise.all([getTranslations(), getFormatter(), getGame(id)]);
  const deaths = game.events.filter((event) => event.type === "player_died").length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-2xl font-semibold tracking-tight">
          {t("Admin.games.detailTitle", { tag: game.playerTag ?? t("Admin.games.noTag") })}
        </span>
        {game.tagHidden && <Badge variant="outline">{t("Admin.games.tagHiddenBadge")}</Badge>}
        {game.playerTag && <TagVisibilityButton sessionId={game.id} hidden={game.tagHidden} />}
        <span className="text-muted-foreground">
          {format.dateTime(new Date(game.startedAt), { dateStyle: "full", timeStyle: "short" })} · {game.cabinet} ·{" "}
          {t("Admin.games.version", { version: game.gameVersion })}
        </span>
        <Button variant="link" size="sm" asChild>
          <Link href={`/sessions/${game.id}`} target="_blank">
            <ExternalLinkIcon />
            {t("Admin.games.publicPage")}
          </Link>
        </Button>
        <DeleteGameButton id={game.id} tag={game.playerTag} redirectTo="/admin/games" />
      </div>

      <KpiGrid>
        <KpiCard
          icon={StarIcon}
          tone={1}
          label={t("Admin.games.score")}
          value={game.finalScore === null ? "—" : format.number(game.finalScore)}
        />
        <KpiCard
          icon={FlagIcon}
          tone={2}
          label={t("Admin.games.outcome")}
          value={game.outcome ? t(`SessionOutcomes.${game.outcome}`) : t("Admin.games.inProgressBadge")}
          caption={game.levels.map((level) => t(`Levels.${level}`)).join(" → ")}
        />
        <KpiCard
          icon={ClockIcon}
          tone={4}
          label={t("Admin.games.duration")}
          value={game.durationMs === null ? "—" : t("Admin.duration", durationParts(game.durationMs))}
        />
        <KpiCard icon={SkullIcon} tone={5} label={t("Admin.overview.died")} value={format.number(deaths)} />
      </KpiGrid>

      <AdminSection title={t("Admin.games.runs")}>
        <Card className="p-5">
          <RunTimeline runs={game.runs} />
        </Card>
      </AdminSection>

      <AdminSection title={t("Admin.games.map")} action={<span className="text-xs text-muted-foreground">{t("Admin.games.mapCaption")}</span>}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {game.runs.map((run, index) => (
            <PathMap key={run.id} run={run} index={index} />
          ))}
        </div>
      </AdminSection>

      <div className="grid gap-6 xl:grid-cols-3">
        <AdminSection title={t("Admin.games.events")} className="xl:col-span-2">
          <Card className="p-4">
            {game.eventsTruncated && (
              <p className="text-xs text-muted-foreground">{t("Admin.games.eventsTruncated", { max: MAX_DETAIL_EVENTS })}</p>
            )}
            <EventsTable events={game.events} runs={game.runs} />
          </Card>
        </AdminSection>
        <AdminSection title={t("Admin.games.review")}>
          <Card>
            {game.review ? (
              <>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Stars
                      value={game.review.rating}
                      label={t("Admin.moderation.stars", { value: game.review.rating })}
                      className="h-4"
                    />
                    <Badge variant="secondary">{t(`Admin.moderation.status.${game.review.status}`)}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="text-sm whitespace-pre-line">{game.review.body}</p>
                  <ReviewActions id={game.review.id} status={game.review.status} />
                </CardContent>
              </>
            ) : (
              <CardContent className="text-sm text-muted-foreground">{t("Admin.games.noReview")}</CardContent>
            )}
          </Card>
        </AdminSection>
      </div>
    </>
  );
}

function GameSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-96" />
      <KpiGrid>
        {Array.from({ length: 4 }, (_, i) => (
          <KpiCardSkeleton key={i} />
        ))}
      </KpiGrid>
      <Skeleton className="h-40" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="aspect-square" />
        ))}
      </div>
    </>
  );
}

export default async function GamePage({ params }: PageProps<"/[locale]/admin/games/[id]">) {
  const t = await getTranslations("Admin.games");
  return (
    <AdminPage
      title={t("title")}
      actions={
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/games">
            <ArrowLeftIcon />
            {t("back")}
          </Link>
        </Button>
      }
    >
      <Suspense fallback={<GameSkeleton />}>
        <Game params={params} />
      </Suspense>
    </AdminPage>
  );
}
