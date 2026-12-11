import { invitationPreviewSchema } from "@ironrune/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { Suspense } from "react";
import { InviteForm } from "@/components/admin/invite-form";
import { serverApiUrl } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.invite");
  return { title: t("title") };
}

type Params = PageProps<"/[locale]/admin/invite/[token]">["params"];

async function getPreview(token: string) {
  await connection();
  try {
    const res = await fetch(`${serverApiUrl}/v1/invitations/${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const parsed = invitationPreviewSchema.safeParse(await res.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function Invite({ params }: { params: Params }) {
  const [{ token }, t] = await Promise.all([params, getTranslations("Admin.invite")]);
  const preview = await getPreview(token);
  if (!preview) return <p className="text-sm text-destructive">{t("invalid")}</p>;
  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">{t("description", { email: preview.email })}</p>
      <InviteForm token={token} email={preview.email} />
    </>
  );
}

export default async function InvitePage({ params }: PageProps<"/[locale]/admin/invite/[token]">) {
  const t = await getTranslations("Admin.invite");
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription className="sr-only">{t("title")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<Skeleton className="h-60 w-full" />}>
          <Invite params={params} />
        </Suspense>
      </CardContent>
    </Card>
  );
}
