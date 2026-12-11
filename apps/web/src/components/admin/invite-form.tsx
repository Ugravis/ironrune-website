"use client";

import { PASSWORD_MIN_LENGTH } from "@ironrune/shared";
import { Button } from "@ironrune/ui/components/button";
import { Input } from "@ironrune/ui/components/input";
import { Label } from "@ironrune/ui/components/label";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useState } from "react";
import { env } from "@/env";
import { useRouter } from "@/i18n/navigation";
import { signIn } from "./sign-in";

type ErrorKey = "invalid" | "weakPassword" | "generic";

export function InviteForm({ token, email }: { token: string; email: string }) {
  const t = useTranslations("Admin.invite");
  const router = useRouter();
  const id = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const password = String(form.get("password"));
    if (password.length < PASSWORD_MIN_LENGTH) return setError("weakPassword");

    setPending(true);
    setError(null);
    try {
      const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/v1/invitations/${encodeURIComponent(token)}/accept`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, password }),
      });
      if (!res.ok) {
        setPending(false);
        return setError(res.status === 404 ? "invalid" : res.status === 400 ? "weakPassword" : "generic");
      }
    } catch {
      setPending(false);
      return setError("generic");
    }
    await signIn(email, password);
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`}>{t("name")}</Label>
        <Input id={`${id}-name`} name="name" autoComplete="name" required maxLength={64} autoFocus />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-password`}>{t("password")}</Label>
        <Input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {t("passwordHint", { min: PASSWORD_MIN_LENGTH })}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error, { min: PASSWORD_MIN_LENGTH })}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
