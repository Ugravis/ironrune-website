"use client";

import { Button } from "@ironrune/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@ironrune/ui/components/dialog";
import { Input } from "@ironrune/ui/components/input";
import { Label } from "@ironrune/ui/components/label";
import { CheckIcon, CopyIcon, UserPlusIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useId, useState, useTransition } from "react";
import { inviteAdmin } from "@/app/[locale]/admin/(panel)/team/actions";
import { withBasePath } from "@/env";
import { getPathname, useRouter } from "@/i18n/navigation";

export function InviteDialog() {
  const t = useTranslations("Admin.team");
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setLink(null);
      setError(null);
      setCopied(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    start(async () => {
      const result = await inviteAdmin(email);
      if (!result.ok) return setError(t(`errors.${result.error}`));
      const path = getPathname({ href: `/admin/invite/${result.token}`, locale });
      setLink(`${window.location.origin}${withBasePath(path)}`);
      router.refresh();
    });
  }

  async function copy() {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlusIcon />
          {t("inviteTitle")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{link ? t("linkReady") : t("inviteTitle")}</DialogTitle>
          <DialogDescription>{link ? t("linkWarning") : t("inviteDescription")}</DialogDescription>
        </DialogHeader>
        {link ? (
          <div className="flex gap-2">
            <Input readOnly value={link} aria-label={t("linkReady")} onFocus={(e) => e.currentTarget.select()} />
            <Button type="button" variant="outline" onClick={copy}>
              {copied ? <CheckIcon /> : <CopyIcon />}
              {copied ? t("copied") : t("copy")}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${id}-email`}>{t("email")}</Label>
              <Input id={`${id}-email`} name="email" type="email" required autoComplete="off" />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? t("inviting") : t("invite")}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
