"use client";

import { Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { deleteGame } from "@/app/[locale]/admin/(panel)/games/actions";
import { ConfirmAction } from "../confirm-action";

interface DeleteGameButtonProps {
  id: string;
  tag: string | null;
  /** Icon only, for table rows. */
  compact?: boolean;
  redirectTo?: string;
}

export function DeleteGameButton({ id, tag, compact = false, redirectTo }: DeleteGameButtonProps) {
  const t = useTranslations("Admin.games");
  return (
    <ConfirmAction
      variant={compact ? "ghost" : "destructive"}
      title={t("deleteConfirm", { tag: tag ?? t("noTag") })}
      description={t("deleteDescription")}
      success={t("deletedDone")}
      label={t("delete")}
      redirectTo={redirectTo}
      action={async () => ((await deleteGame(id)).ok ? null : t("deleteError"))}
    >
      <Trash2Icon />
      {!compact && t("delete")}
    </ConfirmAction>
  );
}
