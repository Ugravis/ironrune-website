import { clientIdSchema, type SessionSummary } from "@ironrune/shared";
import { Badge } from "@ironrune/ui/components/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ironrune/ui/components/table";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewForm } from "@/components/reviews/review-form";
import { ReviewFormGate } from "@/components/reviews/review-form-gate";
import { Link } from "@/i18n/navigation";
import { getSessionSummary } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Session");
  // One page per game: useful to share, not to index.
  return { title: t("title"), description: t("description"), robots: { index: false } };
}

/** `m:ss` */
function formatDuration(ms: number) {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

async function Summary({ params }: { params: PageProps<"/[locale]/sessions/[id]">["params"] }) {
  const { id } = await params;
  const session = clientIdSchema.safeParse(id).success ? await getSessionSummary(id) : null;
  if (!session) notFound();

  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const num = (value: number | null) => (value === null ? "—" : format.number(value));

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          {t("Session.startedAt")} {format.dateTime(new Date(session.startedAt), { dateStyle: "long", timeStyle: "short" })}
        </p>
        <h1 className="font-mono text-5xl font-semibold tracking-widest">
          {session.playerTag ?? <span className="font-sans text-3xl tracking-tight">{t("Session.anonymous")}</span>}
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <SummaryCard label={t("Session.finalScore")} value={num(session.finalScore)} />
        <SummaryCard label={t("Session.rank")} value={session.rank === null ? "—" : `#${session.rank}`} />
        <SummaryCard
          label={t("Session.outcome")}
          value={session.outcome ? t(`SessionOutcomes.${session.outcome}`) : t("Session.inProgress")}
        />
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">{t("Session.levels")}</h2>
        <LevelsTable levels={session.levels} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">{t("Session.bosses")}</h2>
        {session.bossesDefeated.length === 0 ? (
          <p className="text-muted-foreground">{t("Session.noBoss")}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {session.bossesDefeated.map((boss) => (
              <li key={boss}>
                <Badge>{t(`Foes.${boss}`)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* `#review`: the cabinet's end-of-game QR code can land here directly. */}
      <Card id="review" className="max-w-xl scroll-mt-20">
        <CardHeader>
          <CardTitle>{t("Reviews.formTitleSession")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ReviewFormGate>
            <ReviewForm sessionId={session.id} playerTag={session.playerTag} />
          </ReviewFormGate>
        </CardContent>
      </Card>
    </>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="gap-2">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
      </CardHeader>
      <CardContent>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
      </CardContent>
    </Card>
  );
}

async function LevelsTable({ levels }: { levels: SessionSummary["levels"] }) {
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const num = (value: number | null) => (value === null ? "—" : format.number(value));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("Session.level")}</TableHead>
          <TableHead className="text-right">{t("Session.score")}</TableHead>
          <TableHead className="text-right">{t("Session.duration")}</TableHead>
          <TableHead className="hidden text-right md:table-cell">{t("Session.kills")}</TableHead>
          <TableHead className="hidden text-right md:table-cell">{t("Session.damageDealt")}</TableHead>
          <TableHead className="hidden text-right md:table-cell">{t("Session.damageTaken")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {levels.map((run, i) => (
          <TableRow key={`${run.level}-${i}`}>
            <TableCell>
              <div className="flex flex-wrap items-center gap-2">
                {t(`Levels.${run.level}`)}
                {run.outcome && (
                  <Badge variant={run.outcome === "cleared" ? "default" : "secondary"}>
                    {t(`LevelOutcomes.${run.outcome}`)}
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums">{num(run.score)}</TableCell>
            <TableCell className="text-right font-mono tabular-nums">
              {run.durationMs === null ? "—" : formatDuration(run.durationMs)}
            </TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{num(run.kills)}</TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{num(run.damageDealt)}</TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{num(run.damageTaken)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function SummarySkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-12 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-48" />
    </>
  );
}

export default async function SessionPage({ params }: PageProps<"/[locale]/sessions/[id]">) {
  const t = await getTranslations("Session");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12">
      <Suspense fallback={<SummarySkeleton />}>
        <Summary params={params} />
      </Suspense>
      <Link href="/leaderboard" className="text-sm text-muted-foreground hover:text-foreground">
        ← {t("backToLeaderboard")}
      </Link>
    </main>
  );
}
