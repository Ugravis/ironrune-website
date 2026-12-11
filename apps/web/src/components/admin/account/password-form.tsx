"use client";

import { PASSWORD_MIN_LENGTH } from "@ironrune/shared";
import { Button } from "@ironrune/ui/components/button";
import { Input } from "@ironrune/ui/components/input";
import { Label } from "@ironrune/ui/components/label";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { changePassword, type PasswordChangeError } from "@/app/[locale]/admin/(panel)/account/actions";

type FormError = PasswordChangeError | "mismatch";

export function PasswordForm() {
  const t = useTranslations("Admin.account");
  const id = useId();
  const [error, setError] = useState<FormError | null>(null);
  const [pending, start] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const [current, next, confirm] = ["current", "next", "confirm"].map((name) => String(data.get(name)));
    if (next !== confirm) return setError("mismatch");
    setError(null);
    start(async () => {
      const result = await changePassword(current!, next!);
      if (!result.ok) return setError(result.error);
      form.reset();
      toast.success(t("saved"));
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {/* Lets password managers pair the new password with the account. */}
      <input type="text" name="username" autoComplete="username" hidden readOnly />
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-current`}>{t("currentPassword")}</Label>
        <Input id={`${id}-current`} name="current" type="password" autoComplete="current-password" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-next`}>{t("newPassword")}</Label>
        <Input
          id={`${id}-next`}
          name="next"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {t("passwordHint", { min: PASSWORD_MIN_LENGTH })}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-confirm`}>{t("confirmPassword")}</Label>
        <Input
          id={`${id}-confirm`}
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${error}`, { min: PASSWORD_MIN_LENGTH })}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
