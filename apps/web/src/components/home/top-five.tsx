import { Skeleton } from "@ironrune/ui/components/skeleton";
import { getFormatter, getTranslations } from "next-intl/server";
import { Unavailable } from "@/components/layout/page-header";
import { Link } from "@/i18n/navigation";
import { getLeaderboard } from "@/lib/api";

/** Top players as a staircase of rows. */
export async function TopFive() {
  const [t, format, board] = await Promise.all([getTranslations(), getFormatter(), getLeaderboard({ limit: 5 })]);
  if (!board) return <Unavailable>{t("Common.unavailable")}</Unavailable>;
  if (board.entries.length === 0) return <Unavailable>{t("Common.empty")}</Unavailable>;

  return (
    <ol className="flex flex-col gap-2">
      {board.entries.map((e, i) => (
        <li key={e.sessionId} className="flex items-center gap-4 bg-card p-3 shadow-sm sm:[margin-left:var(--step)]" style={{ "--step": `${i * 1.25}rem` } as React.CSSProperties}>
          <span className="w-10 font-display text-4xl font-bold text-primary">{e.rank}</span>
          <Link href={`/sessions/${e.sessionId}`} className="flex-1 font-display text-3xl tracking-[0.3em] hover:text-primary">
            {e.playerTag}
          </Link>
          <span className="font-semibold tabular-nums">{format.number(e.score)}</span>
          <span className="hidden w-28 text-right text-sm text-muted-foreground sm:block">
            {format.dateTime(new Date(e.achievedAt), { dateStyle: "medium" })}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function TopFiveSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-16" />
      ))}
    </div>
  );
}
