import { Button } from "@ironrune/ui/components/button";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** Previous / next links keeping the other query parameters. */
export async function Pagination({
  pathname,
  query,
  page,
  total,
  pageSize,
}: {
  pathname: string;
  query: Record<string, string | undefined>;
  page: number;
  total: number;
  pageSize: number;
}) {
  const t = await getTranslations("Admin.moderation");
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) return null;
  const href = (p: number) => ({
    pathname,
    query: Object.fromEntries(Object.entries({ ...query, page: String(p) }).filter(([, v]) => v !== undefined)) as Record<
      string,
      string
    >,
  });

  return (
    <nav className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
      <span>{t("page", { page, pages })}</span>
      <span className="flex gap-2">
        {page > 1 ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={href(page - 1)}>
              <ChevronLeftIcon />
              {t("previous")}
            </Link>
          </Button>
        ) : null}
        {page < pages ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={href(page + 1)}>
              {t("next")}
              <ChevronRightIcon />
            </Link>
          </Button>
        ) : null}
      </span>
    </nav>
  );
}
