import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { requireCurrentAdmin } from "@/lib/admin-api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.overview");
  return { title: t("title") };
}

async function Welcome() {
  const [t, admin] = await Promise.all([getTranslations("Admin.overview"), requireCurrentAdmin()]);
  return <p className="text-sm text-muted-foreground">{t("description", { name: admin.name })}</p>;
}

export default async function AdminOverviewPage() {
  const t = await getTranslations("Admin.overview");
  return (
    <AdminPage title={t("title")}>
      <Suspense>
        <Welcome />
      </Suspense>
    </AdminPage>
  );
}
