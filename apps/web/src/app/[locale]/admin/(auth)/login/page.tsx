import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { redirect } from "@/i18n/navigation";
import { getCurrentAdmin } from "@/lib/admin-api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.login");
  return { title: t("title") };
}

/** Already signed in: straight to the dashboard. */
async function SignedInRedirect() {
  if (await getCurrentAdmin()) redirect({ href: "/admin", locale: await getLocale() });
  return <LoginForm />;
}

export default async function LoginPage() {
  const t = await getTranslations("Admin.login");
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<Skeleton className="h-52 w-full" />}>
          <SignedInRedirect />
        </Suspense>
      </CardContent>
    </Card>
  );
}
