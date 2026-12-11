"use client";

import { Button } from "@ironrune/ui/components/button";
import { Input } from "@ironrune/ui/components/input";
import { BanIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";
import { banTag } from "@/app/[locale]/admin/(panel)/moderation/actions";
import { useRouter } from "@/i18n/navigation";

export function BanTagForm() {
  const t = useTranslations("Admin.moderation");
  const router = useRouter();
  const [value, setValue] = useState("");
  const [pending, start] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    start(async () => {
      const result = await banTag(value);
      if (!result.ok) {
        toast.error(result.error === "invalid" ? t("banInvalid") : t("error"));
        return;
      }
      setValue("");
      toast.success(t("banDone"));
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        value={value}
        onChange={(e) => setValue(e.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3))}
        placeholder={t("banPlaceholder")}
        aria-label={t("banPlaceholder")}
        className="w-36 font-mono"
        pattern="[A-Z]{3}"
        required
      />
      <Button type="submit" variant="destructive" size="sm" disabled={pending || value.length !== 3} className="h-9">
        <BanIcon />
        {t("ban")}
      </Button>
    </form>
  );
}
