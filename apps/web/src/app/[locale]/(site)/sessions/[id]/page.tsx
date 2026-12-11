import { clientIdSchema, type SessionSummary } from "@ironrune/shared";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SectionTitle } from "@/components/layout/page-header";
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

const OUTCOME_TONE: Record<NonNullable<SessionSummary["levels"][number]["outcome"]>, string> = {
  cleared: "bg-primary text-primary-foreground",
  died: "bg-ink text-ink-foreground",
  abandoned: "bg-muted text-muted-foreground",
};

async function Summary({ params }: { params: PageProps<"/[locale]/sessions/[id]">["params"] }) {
  const { id } = await params;
  const session = clientIdSchema.safeParse(id).success ? await getSessionSummary(id) : null;
  if (!session) notFound();

  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);

  return (
    <>
      {/* Dark scoreboard: tag on the left, final score and rank on the right. */}
      <section className="grid gap-8 bg-ink p-6 text-ink-foreground sm:p-10 md:grid-cols-[1fr_auto] md:items-end [clip-path:polygon(0_0,100%_0,100%_90%,94%_100%,0_100%)]">
        <div className="flex flex-col gap-3">
          <p className="font-display text-sm tracking-[0.3em] text-ink-foreground/60 uppercase">
            {t("Session.startedAt")} {format.dateTime(new Date(session.startedAt), { dateStyle: "long", timeStyle: "short" })}
          </p>
          <h1 className="font-display text-7xl leading-none font-bold tracking-[0.2em] uppercase sm:text-8xl">
            {session.playerTag ?? <span className="text-5xl tracking-normal">{t("Session.anonymous")}</span>}
          </h1>
          <p className="-skew-x-12 self-start bg-primary px-3 py-1 font-display text-sm font-bold tracking-[0.2em] text-primary-foreground uppercase">
            <span className="inline-block skew-x-12">
              {session.outcome ? t(`SessionOutcomes.${session.outcome}`) : t("Session.inProgress")}
            </span>
          </p>
        </div>
        <dl className="flex gap-10 md:text-right">
          <div className="flex flex-col-reverse">
            <dt className="font-display text-sm tracking-[0.3em] text-ink-foreground/60 uppercase">{t("Session.rank")}</dt>
            <dd className="font-display text-5xl font-bold text-primary tabular-nums">{session.rank === null ? "—" : `#${session.rank}`}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="font-display text-sm tracking-[0.3em] text-ink-foreground/60 uppercase">{t("Session.finalScore")}</dt>
            <dd className="font-display text-6xl font-bold tabular-nums sm:text-7xl">
              {session.finalScore === null ? "—" : format.number(session.finalScore)}
            </dd>
          </div>
        </dl>
      </section>

      <section>
        <SectionTitle>{t("Session.levels")}</SectionTitle>
        <LevelRuns levels={session.levels} />
      </section>

      <section>
        <SectionTitle>{t("Session.bosses")}</SectionTitle>
        {session.bossesDefeated.length === 0 ? (
          <p className="text-muted-foreground">{t("Session.noBoss")}</p>
        ) : (
          <ul className="flex flex-wrap gap-3">
            {session.bossesDefeated.map((boss) => (
              <li key={boss} className="-skew-x-12 border-l-8 border-primary bg-panel px-5 py-2">
                <span className="inline-block skew-x-12 font-display text-2xl font-bold uppercase">{t(`Foes.${boss}`)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* `#review`: the cabinet's end-of-game QR code can land here directly. */}
      <section id="review" className="flex max-w-xl scroll-mt-24 flex-col gap-4 border-t-4 border-primary bg-panel p-6">
        <h2 className="font-display text-3xl font-bold uppercase">{t("Reviews.formTitleSession")}</h2>
        <ReviewFormGate>
          <ReviewForm sessionId={session.id} playerTag={session.playerTag} />
        </ReviewFormGate>
      </section>
    </>
  );
}

/** One row per level played: name and outcome, then its numbers. */
async function LevelRuns({ levels }: { levels: SessionSummary["levels"] }) {
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  const num = (value: number | null) => (value === null ? "—" : format.number(value));

  return (
    <ol className="flex flex-col gap-2">
      {levels.map((run, i) => {
        const stats = [
          { label: t("Session.score"), value: num(run.score) },
          { label: t("Session.duration"), value: run.durationMs === null ? "—" : formatDuration(run.durationMs) },
          { label: t("Session.kills"), value: num(run.kills) },
          { label: t("Session.damageDealt"), value: num(run.damageDealt) },
          { label: t("Session.damageTaken"), value: num(run.damageTaken) },
        ];
        return (
          <li key={`${run.level}-${i}`} className="grid gap-4 bg-panel p-4 sm:p-5 lg:grid-cols-[14rem_1fr] lg:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-sm text-muted-foreground tabular-nums">0{i + 1}</span>
              <h3 className="font-display text-3xl font-bold uppercase">{t(`Levels.${run.level}`)}</h3>
              {run.outcome && (
                <span className={`px-2 py-0.5 font-display text-xs tracking-[0.2em] uppercase ${OUTCOME_TONE[run.outcome]}`}>
                  {t(`LevelOutcomes.${run.outcome}`)}
                </span>
              )}
            </div>
            <dl className="grid grid-cols-3 gap-4 sm:grid-cols-5">
              {stats.map((s, j) => (
                <div key={s.label} className={`flex flex-col-reverse ${j > 2 ? "hidden sm:flex" : ""}`}>
                  <dt className="text-xs tracking-[0.15em] text-muted-foreground uppercase">{s.label}</dt>
                  <dd className="font-display text-2xl font-bold tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ol>
  );
}

function SummarySkeleton() {
  return (
    <>
      <Skeleton className="h-64" />
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    </>
  );
}

export default async function SessionPage({ params }: PageProps<"/[locale]/sessions/[id]">) {
  const t = await getTranslations("Session");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-12">
      <Suspense fallback={<SummarySkeleton />}>
        <Summary params={params} />
      </Suspense>
      <Link href="/leaderboard" className="font-display text-sm tracking-[0.3em] text-muted-foreground uppercase hover:text-primary">
        ← {t("backToLeaderboard")}
      </Link>
    </main>
  );
}
