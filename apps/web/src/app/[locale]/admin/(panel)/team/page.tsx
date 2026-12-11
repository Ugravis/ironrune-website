import { adminsResponseSchema, invitationsResponseSchema } from "@ironrune/shared";
import { Badge } from "@ironrune/ui/components/badge";
import { Card } from "@ironrune/ui/components/card";
import { Skeleton } from "@ironrune/ui/components/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ironrune/ui/components/table";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AdminPage, AdminSection } from "@/components/admin/admin-page";
import { InviteDialog } from "@/components/admin/team/invite-dialog";
import { RemoveAdminButton, RevokeInvitationButton } from "@/components/admin/team/team-actions";
import { adminGet, requireCurrentAdmin } from "@/lib/admin-api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin.team");
  return { title: t("title") };
}

async function Admins() {
  const [t, format, me, admins] = await Promise.all([
    getTranslations("Admin"),
    getFormatter(),
    requireCurrentAdmin(),
    adminGet("/admins", adminsResponseSchema),
  ]);
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("team.name")}</TableHead>
            <TableHead>{t("team.email")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("team.since")}</TableHead>
            <TableHead className="text-right">{t("common.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {admins.items.map((admin) => (
            <TableRow key={admin.id}>
              <TableCell className="font-medium">
                {admin.name}
                {admin.id === me.id && (
                  <Badge variant="secondary" className="ml-2">
                    {t("team.you")}
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{admin.email}</TableCell>
              <TableCell className="hidden text-muted-foreground sm:table-cell">
                {format.dateTime(new Date(admin.createdAt), { dateStyle: "medium" })}
              </TableCell>
              <TableCell className="text-right">
                {admin.id !== me.id && <RemoveAdminButton id={admin.id} email={admin.email} isSelf={false} />}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

async function Invitations() {
  const [t, format, invitations] = await Promise.all([
    getTranslations("Admin"),
    getFormatter(),
    adminGet("/invitations", invitationsResponseSchema),
  ]);
  const now = new Date();
  if (invitations.items.length === 0) {
    return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{t("team.noInvitations")}</p>;
  }
  return (
    <Card className="py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("team.email")}</TableHead>
            <TableHead>{t("team.expires")}</TableHead>
            <TableHead className="text-right">{t("common.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invitations.items.map((invitation) => (
            <TableRow key={invitation.id}>
              <TableCell className="font-medium">{invitation.email}</TableCell>
              <TableCell className="text-muted-foreground">
                {format.relativeTime(new Date(invitation.expiresAt), now)}
              </TableCell>
              <TableCell className="text-right">
                <RevokeInvitationButton id={invitation.id} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export default async function TeamPage() {
  const t = await getTranslations("Admin.team");
  return (
    <AdminPage title={t("title")} description={t("description")} actions={<InviteDialog />}>
      <AdminSection title={t("admins")}>
        <Suspense fallback={<Skeleton className="h-40" />}>
          <Admins />
        </Suspense>
      </AdminSection>
      <AdminSection title={t("invitations")}>
        <Suspense fallback={<Skeleton className="h-24" />}>
          <Invitations />
        </Suspense>
      </AdminSection>
    </AdminPage>
  );
}
