"use client";

import type { ReviewStatus } from "@ironrune/shared";
import { CheckIcon, EyeIcon, EyeOffIcon, Trash2Icon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  deleteReview,
  setReviewStatus,
  setTagHidden,
  unbanTag,
} from "@/app/[locale]/admin/(panel)/moderation/actions";
import { ConfirmAction } from "../confirm-action";

export function ReviewActions({ id, status }: { id: string; status: ReviewStatus }) {
  const t = useTranslations("Admin.moderation");
  const err = (ok: boolean) => (ok ? null : t("error"));
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "approved" && (
        <ConfirmAction
          confirm={false}
          title={t("approve")}
          success={t("approvedDone")}
          action={async () => err((await setReviewStatus(id, "approved")).ok)}
        >
          <CheckIcon />
          {t("approve")}
        </ConfirmAction>
      )}
      {status !== "rejected" && (
        <ConfirmAction
          confirm={false}
          title={t("reject")}
          success={t("rejectedDone")}
          action={async () => err((await setReviewStatus(id, "rejected")).ok)}
        >
          <EyeOffIcon />
          {t("reject")}
        </ConfirmAction>
      )}
      <ConfirmAction
        variant="ghost"
        title={t("deleteConfirm")}
        success={t("deletedDone")}
        label={t("delete")}
        action={async () => err((await deleteReview(id)).ok)}
      >
        <Trash2Icon />
      </ConfirmAction>
    </div>
  );
}

export function TagVisibilityButton({ sessionId, hidden }: { sessionId: string; hidden: boolean }) {
  const t = useTranslations("Admin.moderation");
  return (
    <ConfirmAction
      confirm={false}
      title={hidden ? t("show") : t("hide")}
      success={hidden ? t("shownDone") : t("hiddenDone")}
      action={async () => ((await setTagHidden(sessionId, !hidden)).ok ? null : t("error"))}
    >
      {hidden ? <EyeIcon /> : <EyeOffIcon />}
      {hidden ? t("show") : t("hide")}
    </ConfirmAction>
  );
}

export function UnbanButton({ tag }: { tag: string }) {
  const t = useTranslations("Admin.moderation");
  return (
    <ConfirmAction
      variant="ghost"
      size="icon"
      title={t("unban", { tag })}
      label={t("unban", { tag })}
      success={t("unbanDone")}
      action={async () => ((await unbanTag(tag)).ok ? null : t("error"))}
    >
      <XIcon />
    </ConfirmAction>
  );
}
