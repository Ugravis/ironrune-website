"use client";

import { useTranslations } from "next-intl";
import { removeAdmin, revokeInvitation } from "@/app/[locale]/admin/(panel)/team/actions";
import { ConfirmAction } from "../confirm-action";

export function RemoveAdminButton({ id, email, isSelf }: { id: string; email: string; isSelf: boolean }) {
  const t = useTranslations("Admin.team");
  return (
    <ConfirmAction
      variant="destructive"
      title={t("removeConfirm", { email })}
      success={t("removed")}
      action={async () => {
        const result = await removeAdmin(id, isSelf);
        return result.ok ? null : t(`errors.${result.error}`);
      }}
    >
      {t("remove")}
    </ConfirmAction>
  );
}

export function RevokeInvitationButton({ id }: { id: string }) {
  const t = useTranslations("Admin.team");
  return (
    <ConfirmAction
      confirm={false}
      success={t("revoked")}
      title={t("revoke")}
      action={async () => {
        const result = await revokeInvitation(id);
        return result.ok ? null : t(`errors.${result.error}`);
      }}
    >
      {t("revoke")}
    </ConfirmAction>
  );
}
