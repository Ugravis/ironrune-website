import type { LeaderboardEntry } from "@ironrune/shared";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ironrune/ui/components/table";
import { getFormatter, getTranslations } from "next-intl/server";
import { Unavailable } from "@/components/layout/page-header";
import { Link } from "@/i18n/navigation";

export async function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  const [t, format] = await Promise.all([getTranslations(), getFormatter()]);
  if (entries.length === 0) return <Unavailable>{t("Common.empty")}</Unavailable>;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">{t("Leaderboard.rank")}</TableHead>
          <TableHead>{t("Leaderboard.player")}</TableHead>
          <TableHead className="text-right">{t("Leaderboard.score")}</TableHead>
          <TableHead className="hidden text-right sm:table-cell">{t("Leaderboard.date")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={`${entry.rank}-${entry.sessionId}`}>
            <TableCell className="font-mono text-muted-foreground">{entry.rank}</TableCell>
            <TableCell>
              <Link href={`/sessions/${entry.sessionId}`} className="font-mono font-medium tracking-widest hover:underline">
                {entry.playerTag}
              </Link>
            </TableCell>
            <TableCell className="text-right font-mono tabular-nums">{format.number(entry.score)}</TableCell>
            <TableCell className="hidden text-right text-muted-foreground sm:table-cell">
              {format.dateTime(new Date(entry.achievedAt), { dateStyle: "medium" })}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function LeaderboardTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}
