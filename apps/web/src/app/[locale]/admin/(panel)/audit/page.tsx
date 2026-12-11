import { adminAuditQuerySchema, adminAuditResponseSchema, AUDIT_GROUPS } from "@ironrune/shared";
import { Card } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { LinkTabs } from "@/components/admin/link-tabs";
import { Pagination } from "@/components/admin/pagination";
import { adminGet } from "@/lib/admin-api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.audit");
  return { title: t("title") };
}

const PATH = "/admin/audit";
type SearchParams = PageProps<"/[locale]/admin/audit">["searchParams"];
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** `{ value: 150 }` → `value: 150`. */
function formatDetails(details: Record<string, unknown> | null) {
  if (!details) return null;
  return Object.entries(details)
    .map(([key, value]) => `${key}: ${typeof value === "string" ? value : JSON.stringify(value)}`)
    .join(" · ");
}

async function AuditLog({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = adminAuditQuerySchema.catch({ group: "all", page: 1 }).parse({
    group: first(params.group),
    page: first(params.page),
  });
  const [t, format, data] = await Promise.all([
    getTranslations("Admin.audit"),
    getFormatter(),
    adminGet(`/audit?${new URLSearchParams({ group: query.group, page: String(query.page) })}`, adminAuditResponseSchema),
  ]);

  return (
    <>
      <LinkTabs
        label={t("filter")}
        items={(["all", ...AUDIT_GROUPS] as const).map((group) => ({
          key: group,
          label: t(`groups.${group}`),
          href: { pathname: PATH, query: { group } },
          active: group === query.group,
        }))}
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("date")}</TableHead>
              <TableHead>{t("admin")}</TableHead>
              <TableHead>{t("action")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("target")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("details")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  {t("empty")}
                </TableCell>
              </TableRow>
            )}
            {data.items.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {format.dateTime(new Date(entry.createdAt), { dateStyle: "short", timeStyle: "medium" })}
                </TableCell>
                <TableCell>
                  <span className="font-medium">{entry.adminName}</span>
                  <span className="block text-xs text-muted-foreground">{entry.adminEmail}</span>
                </TableCell>
                <TableCell>{t(`actions.${entry.action}`)}</TableCell>
                <TableCell className="hidden max-w-56 truncate font-mono text-xs md:table-cell">{entry.target ?? "—"}</TableCell>
                <TableCell className="hidden max-w-72 truncate font-mono text-xs text-muted-foreground lg:table-cell">
                  {formatDetails(entry.details) ?? "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Pagination
        pathname={PATH}
        query={{ group: query.group }}
        page={data.page}
        total={data.total}
        pageSize={data.pageSize}
      />
    </>
  );
}

export default async function AuditPage({ searchParams }: PageProps<"/[locale]/admin/audit">) {
  const t = await getTranslations("Admin.audit");
  return (
    <AdminPage title={t("title")} description={t("description")}>
      <Suspense
        fallback={
          <>
            <Skeleton className="h-9 w-full max-w-xl" />
            <Skeleton className="h-[480px]" />
          </>
        }
      >
        <AuditLog searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
