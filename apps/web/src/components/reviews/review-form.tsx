"use client";

import { AUTHOR_NAME_MAX, REVIEW_BODY_MAX, reviewCreateSchema, type ReviewCreate } from "@ironrune/shared";
import { Button } from "@ironrune/ui/components/button";
import { Input } from "@ironrune/ui/components/input";
import { Label } from "@ironrune/ui/components/label";
import { StarsInput } from "@ironrune/ui/components/stars";
import { Textarea } from "@ironrune/ui/components/textarea";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { env } from "@/env";

type ErrorKey = "generic" | "invalid" | "already" | "rateLimited" | "unknownSession" | "closed";
type Status = { type: "idle" | "sending" | "sent" } | { type: "error"; key: ErrorKey };

const ERROR_BY_STATUS: Record<number, ErrorKey> = {
  400: "invalid",
  403: "closed",
  404: "unknownSession",
  409: "already",
  429: "rateLimited",
};

interface ReviewFormProps {
  /** The reviewed game (QR code target). */
  sessionId?: string;
  /** When set, the game signs the review and no pseudonym is asked. */
  playerTag?: string | null;
}

export function ReviewForm({ sessionId, playerTag }: ReviewFormProps) {
  const t = useTranslations("Reviews");
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const [rating, setRating] = useState(0);
  const [status, setStatus] = useState<Status>({ type: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = reviewCreateSchema.safeParse({
      rating,
      body: form.get("body"),
      locale,
      sessionId,
      authorName: playerTag ? undefined : form.get("authorName"),
      website: form.get("website") || undefined,
    } satisfies Record<keyof ReviewCreate, unknown>);
    if (!input.success) return setStatus({ type: "error", key: "invalid" });

    setStatus({ type: "sending" });
    try {
      const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/v1/reviews`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input.data),
      });
      if (!res.ok) return setStatus({ type: "error", key: ERROR_BY_STATUS[res.status] ?? "generic" });
      setStatus({ type: "sent" });
      router.refresh();
    } catch {
      setStatus({ type: "error", key: "generic" });
    }
  }

  if (status.type === "sent") {
    return (
      <p role="status" className="border-l-4 border-primary bg-background p-6">
        {t("success")}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <StarsInput
        name="rating"
        value={rating}
        onChange={setRating}
        legend={t("rating")}
        optionLabel={(value) => t("ratingValue", { value })}
      />
      {playerTag ? (
        <p className="text-sm text-muted-foreground">{t("signedAs", { tag: playerTag })}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-author`}>{t("authorName")}</Label>
          <Input
            id={`${id}-author`}
            name="authorName"
            required
            minLength={2}
            maxLength={AUTHOR_NAME_MAX}
            autoComplete="nickname"
          />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-body`}>{t("body")}</Label>
        <Textarea
          id={`${id}-body`}
          name="body"
          required
          minLength={3}
          maxLength={REVIEW_BODY_MAX}
          rows={4}
          placeholder={t("bodyPlaceholder")}
        />
      </div>
      {/* Honeypot: hidden from people, filled by bots. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px" />
      {status.type === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${status.key}`)}
        </p>
      )}
      <Button type="submit" disabled={status.type === "sending"} size="lg" className="-skew-x-12 self-start px-8 font-display text-base tracking-[0.2em] uppercase">
        <span className="inline-block skew-x-12">{status.type === "sending" ? t("submitting") : t("submit")}</span>
      </Button>
    </form>
  );
}
