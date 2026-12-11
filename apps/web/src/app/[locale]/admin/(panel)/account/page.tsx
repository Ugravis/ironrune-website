import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { PasswordForm } from "@/components/admin/account/password-form";
import { requireCurrentAdmin } from "@/lib/admin-api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.account");
  return { title: t("title") };
}

async function Profile() {
  const [t, me] = await Promise.all([getTranslations("Admin.account"), requireCurrentAdmin()]);
  return (
    <dl className="grid gap-4 text-sm sm:grid-cols-2">
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">{t("name")}</dt>
        <dd className="font-medium">{me.name}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">{t("email")}</dt>
        <dd className="font-medium break-all">{me.email}</dd>
      </div>
    </dl>
  );
}

export default async function AccountPage() {
  const t = await getTranslations("Admin.account");
  return (
    <AdminPage title={t("title")} description={t("description")}>
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("profile")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<Skeleton className="h-10 w-full" />}>
              <Profile />
            </Suspense>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("changePassword")}</CardTitle>
            <CardDescription>{t("passwordDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
