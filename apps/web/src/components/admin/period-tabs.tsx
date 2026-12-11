import type { AdminPeriod } from "@ironrune/shared";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ADMIN_PERIODS } from "@/lib/admin-format";

/** 7 / 30 / 90 days switch, kept in the URL (`?days=`) with the other `query` parameters. */
export async function PeriodTabs({
  pathname,
  current,
  query,
}: {
  pathname: string;
  current: AdminPeriod;
  query?: Record<string, string>;
}) {
  const t = await getTranslations("Admin.period");
  return (
    <nav aria-label={t("label")} className="inline-flex w-fit self-start rounded-lg bg-muted p-1 text-sm">
      {ADMIN_PERIODS.map((days) => (
        <Link
          key={days}
          href={{ pathname, query: { ...query, days } }}
          aria-current={days === current ? "page" : undefined}
          title={t("last", { days })}
          scroll={false}
          className="rounded-md px-3 py-1 text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
        >
          {t("days", { days })}
        </Link>
      ))}
    </nav>
  );
}
